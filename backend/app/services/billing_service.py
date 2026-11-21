from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select, func
from app.models.stay import Stay
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.discount import Discount
from app.models.settings import ResortSettings
from app.schemas.discount import DiscountCreate
from app.schemas.payment import PaymentCreate, RefundCreate, PaymentSplit
from app.schemas.billing import BillSummaryResponse
from app.services.pdf_service import pdf_service
from app.services.storage_service import storage_service


class BillingService:
    @staticmethod
    def recalculate_stay_totals(db: Session, stay: Stay) -> Stay:
        """
        Recalculates the running financial ledger for a stay using Decimals:
        - Room package amount
        - Food orders & custom charges (only active items, excluding cancelled items)
        - Discounts
        - Payments & refunds
        - Outstanding balance
        """
        # 1. Food orders total (strictly ACTIVE items only)
        food_total_stmt = (
            select(func.coalesce(func.sum(OrderItem.line_total), Decimal("0.00")))
            .select_from(OrderItem)
            .join(Order, OrderItem.order_id == Order.id)
            .where(
                Order.stay_id == stay.id,
                OrderItem.status == "active",
            )
        )
        food_total = db.execute(food_total_stmt).scalar() or Decimal("0.00")

        # 2. Total discounts applied to stay
        discounts_stmt = (
            select(func.coalesce(func.sum(Discount.discount_amount), Decimal("0.00")))
            .where(Discount.stay_id == stay.id)
        )
        discount_amount = db.execute(discounts_stmt).scalar() or Decimal("0.00")

        # 3. Subtotal and total amount calculation
        subtotal = stay.package_amount + food_total
        tax_amount = stay.tax_amount or Decimal("0.00")
        total_amount = max(Decimal("0.00"), subtotal - discount_amount + tax_amount)

        # 4. Payments and refunds
        has_payments_count = (
            db.execute(select(func.count(Payment.id)).where(Payment.stay_id == stay.id)).scalar()
            or 0
        )

        if has_payments_count > 0:
            payments_stmt = (
                select(func.coalesce(func.sum(Payment.amount), Decimal("0.00")))
                .where(
                    Payment.stay_id == stay.id,
                    Payment.payment_type.in_(["advance", "regular", "payment"]),
                )
            )
            total_payments = db.execute(payments_stmt).scalar() or Decimal("0.00")

            refunds_stmt = (
                select(func.coalesce(func.sum(Payment.amount), Decimal("0.00")))
                .where(
                    Payment.stay_id == stay.id,
                    Payment.payment_type == "refund",
                )
            )
            total_refunds = db.execute(refunds_stmt).scalar() or Decimal("0.00")

            net_paid = max(Decimal("0.00"), total_payments - total_refunds)
        else:
            net_paid = stay.amount_paid or Decimal("0.00")

        balance_due = max(Decimal("0.00"), total_amount - net_paid)

        # Update ledger on stay record
        stay.subtotal = subtotal
        stay.discount_amount = discount_amount
        stay.total_amount = total_amount
        stay.amount_paid = net_paid
        stay.balance_due = balance_due

        return stay

    @staticmethod
    def apply_discount(db: Session, discount_in: DiscountCreate) -> Discount:
        """
        Applies a fixed or percentage discount to an active stay.
        Validates that discount reason is present and discount cannot exceed the subtotal.
        """
        stay = db.get(Stay, discount_in.stay_id)
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {discount_in.stay_id} not found",
            )
        if stay.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot apply discount to stay in '{stay.status}' status. Only active stays accept discounts.",
            )

        if not discount_in.reason or not discount_in.reason.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A mandatory reason is required to record a discount",
            )

        # Ensure totals are up to date
        BillingService.recalculate_stay_totals(db, stay)

        subtotal = stay.subtotal
        existing_discount = stay.discount_amount

        if discount_in.discount_type == "percentage":
            if discount_in.discount_value <= Decimal("0.00") or discount_in.discount_value > Decimal("100.00"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Percentage discount must be greater than 0% and at most 100%",
                )
            calculated_amount = (
                subtotal * (discount_in.discount_value / Decimal("100.00"))
            ).quantize(Decimal("0.01"))
        elif discount_in.discount_type == "fixed":
            if discount_in.discount_value <= Decimal("0.00"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Fixed discount amount must be greater than zero",
                )
            calculated_amount = discount_in.discount_value.quantize(Decimal("0.01"))
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Discount type must be either 'fixed' or 'percentage'",
            )

        if (existing_discount + calculated_amount) > subtotal:
            max_allowed = max(Decimal("0.00"), subtotal - existing_discount)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Discount of ₹{calculated_amount} exceeds available subtotal. Maximum additional discount allowed: ₹{max_allowed}",
            )

        discount = Discount(
            stay_id=stay.id,
            discount_type=discount_in.discount_type,
            discount_value=discount_in.discount_value,
            discount_amount=calculated_amount,
            reason=discount_in.reason.strip(),
        )
        db.add(discount)
        db.flush()

        BillingService.recalculate_stay_totals(db, stay)
        db.commit()
        db.refresh(discount)
        return discount

    @staticmethod
    def record_payment(db: Session, payment_in: PaymentCreate) -> List[Payment]:
        """
        Records a payment transaction against an active stay.
        Supports single payment or split payments across multiple methods (Cash, UPI, Card).
        """
        stay = db.get(Stay, payment_in.stay_id)
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {payment_in.stay_id} not found",
            )
        if stay.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot record payments for stay in '{stay.status}' status. Only active stays accept payments.",
            )

        created_payments = []

        if payment_in.splits and len(payment_in.splits) > 0:
            # Process split payments
            for split in payment_in.splits:
                if split.amount <= Decimal("0.00"):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Each split payment amount must be greater than zero",
                    )
                p = Payment(
                    stay_id=stay.id,
                    amount=split.amount.quantize(Decimal("0.01")),
                    payment_method=split.payment_method.lower(),
                    transaction_reference=split.transaction_reference.strip() if split.transaction_reference else None,
                    payment_type=payment_in.payment_type or "regular",
                    notes=split.notes.strip() if split.notes else None,
                )
                db.add(p)
                created_payments.append(p)
        else:
            # Process single payment
            if payment_in.amount is None or payment_in.amount <= Decimal("0.00"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Payment amount must be greater than zero",
                )
            if not payment_in.payment_method:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Payment method is required (cash, upi, card)",
                )

            p = Payment(
                stay_id=stay.id,
                amount=payment_in.amount.quantize(Decimal("0.01")),
                payment_method=payment_in.payment_method.lower(),
                transaction_reference=payment_in.transaction_reference.strip() if payment_in.transaction_reference else None,
                payment_type=payment_in.payment_type or "regular",
                notes=payment_in.notes.strip() if payment_in.notes else None,
            )
            db.add(p)
            created_payments.append(p)

        db.flush()

        BillingService.recalculate_stay_totals(db, stay)
        db.commit()

        for p in created_payments:
            db.refresh(p)
        return created_payments

    @staticmethod
    def record_refund(db: Session, refund_in: RefundCreate) -> Payment:
        """
        Records a refund against recorded payments.
        - Validates refund amount against unrefunded balance.
        - Preserves original payment records untouched.
        - Creates an audited refund payment record.
        """
        stay = db.get(Stay, refund_in.stay_id)
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {refund_in.stay_id} not found",
            )

        if not refund_in.reason or not refund_in.reason.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A mandatory reason is required to issue a refund",
            )

        refund_amount = refund_in.amount.quantize(Decimal("0.01"))
        if refund_amount <= Decimal("0.00"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Refund amount must be greater than zero",
            )

        # Calculate total refundable net payments for stay
        stmt_paid = (
            select(func.coalesce(func.sum(Payment.amount), Decimal("0.00")))
            .where(
                Payment.stay_id == stay.id,
                Payment.payment_type.in_(["advance", "regular", "payment"]),
            )
        )
        total_paid = db.execute(stmt_paid).scalar() or Decimal("0.00")

        stmt_refunded = (
            select(func.coalesce(func.sum(Payment.amount), Decimal("0.00")))
            .where(
                Payment.stay_id == stay.id,
                Payment.payment_type == "refund",
            )
        )
        total_refunded = db.execute(stmt_refunded).scalar() or Decimal("0.00")

        max_refundable = total_paid - total_refunded
        if refund_amount > max_refundable:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Refund amount (₹{refund_amount}) exceeds total net refundable payments (₹{max_refundable})",
            )

        # Check original payment constraint if provided
        orig_payment = None
        method = refund_in.payment_method or "cash"
        ref = refund_in.transaction_reference

        if refund_in.original_payment_id:
            orig_payment = db.get(Payment, refund_in.original_payment_id)
            if not orig_payment or orig_payment.stay_id != stay.id:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Original payment with id {refund_in.original_payment_id} not found for this stay",
                )
            if orig_payment.payment_type == "refund":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot issue a refund against another refund record",
                )

            # Check how much of this specific payment was already refunded
            stmt_orig_refunded = (
                select(func.coalesce(func.sum(Payment.amount), Decimal("0.00")))
                .where(
                    Payment.original_payment_id == orig_payment.id,
                    Payment.payment_type == "refund",
                )
            )
            already_refunded_for_orig = db.execute(stmt_orig_refunded).scalar() or Decimal("0.00")
            rem_for_orig = orig_payment.amount - already_refunded_for_orig

            if refund_amount > rem_for_orig:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Refund of ₹{refund_amount} exceeds the remaining refundable amount (₹{rem_for_orig}) for Payment #{orig_payment.id}",
                )

            method = refund_in.payment_method or orig_payment.payment_method
            ref = refund_in.transaction_reference or f"Refund for Payment #{orig_payment.id}"

        refund_record = Payment(
            stay_id=stay.id,
            amount=refund_amount,
            payment_method=method.lower(),
            transaction_reference=ref,
            payment_type="refund",
            original_payment_id=orig_payment.id if orig_payment else None,
            notes=refund_in.reason.strip(),
        )
        db.add(refund_record)
        db.flush()

        BillingService.recalculate_stay_totals(db, stay)
        db.commit()
        db.refresh(refund_record)
        return refund_record

    @staticmethod
    def get_bill_summary(db: Session, stay_id: int) -> BillSummaryResponse:
        """
        Retrieves the complete final bill breakdown for review before checkout.
        """
        stmt = (
            select(Stay)
            .options(
                joinedload(Stay.room),
                joinedload(Stay.guest),
                joinedload(Stay.orders).joinedload(Order.items),
                joinedload(Stay.payments),
                joinedload(Stay.discounts),
            )
            .where(Stay.id == stay_id)
        )
        stay = db.execute(stmt).unique().scalar_one_or_none()
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {stay_id} not found",
            )

        BillingService.recalculate_stay_totals(db, stay)

        total_paid = sum(
            (p.amount for p in stay.payments if p.payment_type in ("advance", "regular", "payment")),
            Decimal("0.00"),
        )
        total_refunded = sum(
            (p.amount for p in stay.payments if p.payment_type == "refund"),
            Decimal("0.00"),
        )
        net_paid = max(Decimal("0.00"), total_paid - total_refunded)
        can_checkout = stay.status == "active" and stay.balance_due == Decimal("0.00")

        return BillSummaryResponse(
            stay_id=stay.id,
            invoice_number=stay.invoice_number,
            room_id=stay.room_id,
            room_number=stay.room.room_number if stay.room else "N/A",
            guest_name=stay.guest.full_name if stay.guest else "Guest",
            guest_mobile=stay.guest.mobile_number if stay.guest else "N/A",
            check_in_at=stay.check_in_at,
            check_out_at=stay.check_out_at,
            status=stay.status,
            package_amount=stay.package_amount,
            package_description=stay.package_description,
            food_total=stay.food_total,
            subtotal=stay.subtotal,
            discount_amount=stay.discount_amount,
            discounts=stay.discounts,
            tax_amount=stay.tax_amount,
            total_amount=stay.total_amount,
            total_paid=total_paid,
            total_refunded=total_refunded,
            net_paid=net_paid,
            balance_due=stay.balance_due,
            can_checkout=can_checkout,
            payments=stay.payments,
            orders=stay.orders,
            created_at=stay.created_at,
            updated_at=stay.updated_at,
        )

    @staticmethod
    def checkout_stay(db: Session, stay_id: int, notes: Optional[str] = None) -> Stay:
        """
        Performs checkout and closes the bill:
        - Verifies stay is active.
        - Enforces zero outstanding balance.
        - Marks stay completed and releases room.
        - Generates invoice number if not already present.
        """
        stay = db.get(Stay, stay_id)
        if not stay:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Stay with id {stay_id} not found",
            )

        if stay.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Stay is already '{stay.status}'. Duplicate checkout is prevented.",
            )

        BillingService.recalculate_stay_totals(db, stay)

        if stay.balance_due > Decimal("0.00"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot checkout with an outstanding balance of ₹{stay.balance_due}. Settle remaining balance before checkout.",
            )

        # Mark stay completed and record checkout timestamp
        stay.status = "completed"
        stay.check_out_at = datetime.now(timezone.utc)

        # Generate invoice number if not present
        if not stay.invoice_number:
            year = datetime.now(timezone.utc).year
            invoice_count = (
                db.execute(
                    select(func.count(Stay.id)).where(Stay.invoice_number.isnot(None))
                ).scalar()
                or 0
            )
            stay.invoice_number = f"INV-{year}-{invoice_count + 1:04d}"

        # Generate immutable PDF invoice and store in persistent storage
        try:
            settings_obj = db.execute(select(ResortSettings)).scalars().first()
            pdf_bytes = pdf_service.generate_invoice_pdf(stay, settings=settings_obj)
            upload_result = storage_service.upload_invoice_pdf(
                pdf_bytes=pdf_bytes,
                filename=f"Invoice-{stay.invoice_number}.pdf",
                stay_id=stay.id,
            )
            stay.invoice_pdf_url = upload_result.get("public_url")
            stay.invoice_storage_key = upload_result.get("storage_key")
        except Exception as e:
            # Fallback path if PDF rendering encounters any edge-case issue
            stay.invoice_pdf_url = f"/api/v1/invoices/{stay.id}/pdf"

        if notes and notes.strip():
            stay.notes = f"{stay.notes} | Checkout: {notes.strip()}" if stay.notes else notes.strip()

        db.commit()
        db.refresh(stay)
        return stay


billing_service = BillingService()
