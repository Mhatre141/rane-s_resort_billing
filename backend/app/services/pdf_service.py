import os
from decimal import Decimal
from io import BytesIO
from datetime import datetime
from typing import Optional

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
    HRFlowable,
    KeepTogether,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT

from app.models.stay import Stay
from app.models.settings import ResortSettings


# Coastal Luxury Color Palette
OCEAN_PRIMARY = colors.HexColor("#245B68")
OCEAN_DARK = colors.HexColor("#1A434D")
SEAFOAM = colors.HexColor("#8DBFC0")
SAND = colors.HexColor("#F4EBDD")
IVORY = colors.HexColor("#FAF8F2")
DRIFTWOOD = colors.HexColor("#B89570")
TEXT_CHARCOAL = colors.HexColor("#2D3748")
TEXT_MUTED = colors.HexColor("#718096")
BORDER_LIGHT = colors.HexColor("#E2E8F0")
SUCCESS_GREEN = colors.HexColor("#2E7D32")
ACCENT_RED = colors.HexColor("#C53030")


class PDFInvoiceService:
    """
    ReportLab PDF Generation Service for Rane's Resort.
    Produces high-fidelity, coastal-luxury formatted invoices.
    """

    @staticmethod
    def _find_logo_path(settings_logo: Optional[str] = None) -> Optional[str]:
        """Locates the official resort logo file on disk if available."""
        possible_paths = [
            settings_logo,
            os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "frontend", "public", "assets", "logo", "resort-logo.png")),
            os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "frontend", "public", "assets", "ranes-resort-logo.png")),
            os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "static", "resort-logo.png")),
        ]
        for p in possible_paths:
            if p and os.path.exists(p) and os.path.isfile(p):
                return p
        return None

    @classmethod
    def generate_invoice_pdf(
        cls, stay: Stay, settings: Optional[ResortSettings] = None
    ) -> bytes:
        """
        Generates an official PDF invoice for a completed stay.
        Includes stay packages, active food orders, custom charges, discounts,
        payment audit trails, and configurable GST taxes.
        """
        buffer = BytesIO()

        # A4 page with 0.5-inch (36pt) margins for maximum printable area
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=36,
            rightMargin=36,
            topMargin=36,
            bottomMargin=36,
        )

        styles = getSampleStyleSheet()

        # Custom Typography Styles
        title_style = ParagraphStyle(
            "ResortTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=26,
            textColor=OCEAN_PRIMARY,
        )

        subtitle_style = ParagraphStyle(
            "ResortSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            textColor=DRIFTWOOD,
        )

        contact_style = ParagraphStyle(
            "ResortContact",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8,
            leading=11,
            textColor=TEXT_MUTED,
        )

        invoice_title_style = ParagraphStyle(
            "InvoiceTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            alignment=TA_RIGHT,
            textColor=OCEAN_PRIMARY,
        )

        invoice_meta_style = ParagraphStyle(
            "InvoiceMeta",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12,
            alignment=TA_RIGHT,
            textColor=TEXT_CHARCOAL,
        )

        section_heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=14,
            textColor=OCEAN_DARK,
            spaceAfter=4,
        )

        body_style = ParagraphStyle(
            "TableBody",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8,
            leading=11,
            textColor=TEXT_CHARCOAL,
        )

        body_bold = ParagraphStyle(
            "TableBodyBold",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            leading=11,
            textColor=TEXT_CHARCOAL,
        )

        body_right = ParagraphStyle(
            "TableBodyRight",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8,
            leading=11,
            alignment=TA_RIGHT,
            textColor=TEXT_CHARCOAL,
        )

        body_right_bold = ParagraphStyle(
            "TableBodyRightBold",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.5,
            leading=11,
            alignment=TA_RIGHT,
            textColor=OCEAN_PRIMARY,
        )

        footer_style = ParagraphStyle(
            "FooterText",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            leading=10,
            alignment=TA_CENTER,
            textColor=TEXT_MUTED,
        )

        story = []

        # -------------------------------------------------------------------------
        # 1. HEADER SECTION (Brand & Invoice Metadata)
        # -------------------------------------------------------------------------
        resort_name = settings.resort_name if settings else "Rane's Resort"
        resort_phone = settings.contact_number if settings else "+91 98201 54321"
        resort_email = settings.email if settings else "stay@ranesresort.com"
        resort_addr = settings.address if settings else "Devbagh Beach Road, Malvan, Maharashtra 416606"

        logo_path = cls._find_logo_path(settings.logo_url if settings else None)

        if logo_path:
            logo_img = Image(logo_path, width=80, height=45)
            brand_content = [
                logo_img,
                Spacer(1, 4),
                Paragraph(resort_name, title_style),
                Paragraph("Beachside Cottages & Luxury Stays", subtitle_style),
                Paragraph(f"{resort_addr}<br/>Phone: {resort_phone} | Email: {resort_email}", contact_style),
            ]
        else:
            brand_content = [
                Paragraph(resort_name.upper(), title_style),
                Paragraph("Beachside Cottages & Luxury Stays", subtitle_style),
                Paragraph(f"{resort_addr}<br/>Phone: {resort_phone} | Email: {resort_email}", contact_style),
            ]

        inv_number = stay.invoice_number or f"INV-{stay.id:04d}"
        inv_date = (stay.check_out_at or datetime.now()).strftime("%d %b %Y, %I:%M %p")

        meta_content = [
            Paragraph("TAX INVOICE / BILL OF SUPPLY", invoice_title_style),
            Spacer(1, 4),
            Paragraph(f"<b>Invoice No:</b> <font color='#245B68'>{inv_number}</font>", invoice_meta_style),
            Paragraph(f"<b>Date:</b> {inv_date}", invoice_meta_style),
            Paragraph(f"<b>Cottage:</b> Room {stay.room.room_number if stay.room else stay.room_id}", invoice_meta_style),
            Paragraph(f"<b>Bill Status:</b> <font color='#2E7D32'><b>{stay.status.upper()}</b></font>", invoice_meta_style),
        ]

        header_table = Table(
            [[brand_content, meta_content]],
            colWidths=[310, 213],
        )
        header_table.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ])
        )
        story.append(header_table)

        # Decorative Divider
        story.append(Spacer(1, 10))
        story.append(HRFlowable(width="100%", thickness=1.5, color=SEAFOAM, spaceBefore=2, spaceAfter=8))

        # -------------------------------------------------------------------------
        # 2. GUEST & STAY PARTICULARS
        # -------------------------------------------------------------------------
        check_in_str = stay.check_in_at.strftime("%d %b %Y, %I:%M %p")
        check_out_str = (
            stay.check_out_at.strftime("%d %b %Y, %I:%M %p")
            if stay.check_out_at
            else "Active Stay"
        )
        guest_name = stay.guest.full_name if stay.guest else "Valued Guest"
        guest_mobile = stay.guest.mobile_number if stay.guest else "N/A"
        guest_email = stay.guest.email if (stay.guest and stay.guest.email) else "N/A"

        guest_info_data = [
            [
                Paragraph("<b>GUEST DETAILS</b>", section_heading_style),
                Paragraph("<b>STAY DETAILS</b>", section_heading_style),
            ],
            [
                Paragraph(f"<b>Name:</b> {guest_name}<br/><b>Mobile:</b> {guest_mobile}<br/><b>Email:</b> {guest_email}", body_style),
                Paragraph(
                    f"<b>Cottage Room:</b> {stay.room.room_number if stay.room else stay.room_id}<br/>"
                    f"<b>Guests:</b> {stay.number_of_guests} Person(s)<br/>"
                    f"<b>Check-in:</b> {check_in_str}<br/>"
                    f"<b>Check-out:</b> {check_out_str}",
                    body_style,
                ),
            ],
        ]

        guest_table = Table(guest_info_data, colWidths=[260, 263])
        guest_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), IVORY),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER_LIGHT),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ])
        )
        story.append(guest_table)
        story.append(Spacer(1, 12))

        # -------------------------------------------------------------------------
        # 3. ITEMIZED CHARGES TABLE (Room Package + Active Orders + Custom Items)
        # -------------------------------------------------------------------------
        story.append(Paragraph("<b>BILLABLE SERVICES & CHARGES</b>", section_heading_style))

        items_table_data = [
            [
                Paragraph("<b>#</b>", body_bold),
                Paragraph("<b>Item / Service Description</b>", body_bold),
                Paragraph("<b>Category</b>", body_bold),
                Paragraph("<b>Qty</b>", body_right_bold),
                Paragraph("<b>Unit Rate (₹)</b>", body_right_bold),
                Paragraph("<b>Amount (₹)</b>", body_right_bold),
            ]
        ]

        item_idx = 1

        # A. Room Package
        pkg_desc = stay.package_description or "Cottage Stay Package"
        items_table_data.append([
            Paragraph(str(item_idx), body_style),
            Paragraph(f"<b>{pkg_desc}</b><br/><font color='#718096'>Agreed cottage accommodation rate</font>", body_style),
            Paragraph("Accommodation", body_style),
            Paragraph("1", body_right),
            Paragraph(f"{Number(stay.package_amount):.2f}", body_right),
            Paragraph(f"{Number(stay.package_amount):.2f}", body_right_bold),
        ])
        item_idx += 1

        # B. Food Orders & Custom Charges (Active only)
        if stay.orders:
            for order in stay.orders:
                for item in order.items:
                    if item.status == "active":
                        items_table_data.append([
                            Paragraph(str(item_idx), body_style),
                            Paragraph(item.item_name_snapshot, body_style),
                            Paragraph(
                                "F&B" if item.menu_item_id else "Room Service / Extra",
                                body_style,
                            ),
                            Paragraph(str(item.quantity), body_right),
                            Paragraph(f"{Number(item.unit_price_snapshot):.2f}", body_right),
                            Paragraph(f"{Number(item.line_total):.2f}", body_right_bold),
                        ])
                        item_idx += 1

        col_widths = [24, 230, 95, 34, 70, 70]
        items_table = Table(items_table_data, colWidths=col_widths, repeatRows=1)
        items_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), SAND),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER_LIGHT),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                ("ALIGN", (3, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )
        story.append(items_table)
        story.append(Spacer(1, 10))

        # -------------------------------------------------------------------------
        # 4. FINANCIAL SUMMARY & TOTALS
        # -------------------------------------------------------------------------
        tax_enabled = settings.tax_enabled if settings else False
        tax_pct = settings.tax_percentage if settings else Decimal("0.00")

        summary_rows = [
            [Paragraph("Subtotal (Accommodation + Services):", body_style), Paragraph(f"₹{Number(stay.subtotal):.2f}", body_right_bold)],
        ]

        if stay.discounts:
            for d in stay.discounts:
                summary_rows.append([
                    Paragraph(f"Discount ({d.reason}):", body_style),
                    Paragraph(f"-₹{Number(d.discount_amount):.2f}", body_right),
                ])
        elif stay.discount_amount > Decimal("0.00"):
            summary_rows.append([
                Paragraph("Discounts Applied:", body_style),
                Paragraph(f"-₹{Number(stay.discount_amount):.2f}", body_right),
            ])

        if tax_enabled and tax_pct > Decimal("0.00"):
            summary_rows.append([
                Paragraph(f"Goods & Services Tax (GST @ {tax_pct}%):", body_style),
                Paragraph(f"+₹{Number(stay.tax_amount):.2f}", body_right),
            ])
        else:
            summary_rows.append([
                Paragraph("Taxes & Levies:", body_style),
                Paragraph("₹0.00 (Exempt/Inclusive)", body_right),
            ])

        summary_rows.extend([
            [Paragraph("<b>TOTAL INVOICE AMOUNT:</b>", body_bold), Paragraph(f"<b>₹{Number(stay.total_amount):.2f}</b>", body_right_bold)],
            [Paragraph("Total Payments Received (Net):", body_style), Paragraph(f"₹{Number(stay.amount_paid):.2f}", body_right)],
            [
                Paragraph("<b>FINAL OUTSTANDING BALANCE:</b>", body_bold),
                Paragraph(
                    f"<b>₹{Number(stay.balance_due):.2f}</b>",
                    ParagraphStyle(
                        "BalDue",
                        parent=body_right_bold,
                        textColor=SUCCESS_GREEN if stay.balance_due == Decimal("0.00") else ACCENT_RED,
                    ),
                ),
            ],
        ])

        summary_table = Table(summary_rows, colWidths=[363, 160])
        summary_table.setStyle(
            TableStyle([
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("LINEBELOW", (0, -3), (-1, -3), 1, OCEAN_PRIMARY),
                ("LINEBELOW", (0, -1), (-1, -1), 1.5, OCEAN_PRIMARY),
                ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ])
        )

        story.append(KeepTogether([summary_table]))
        story.append(Spacer(1, 10))

        # -------------------------------------------------------------------------
        # 5. PAYMENT & TRANSACTION AUDIT TABLE
        # -------------------------------------------------------------------------
        if stay.payments:
            pay_heading = Paragraph("<b>RECORDED PAYMENTS & SETTLEMENTS</b>", section_heading_style)
            pay_table_data = [
                [
                    Paragraph("<b>Date & Time</b>", body_bold),
                    Paragraph("<b>Type</b>", body_bold),
                    Paragraph("<b>Method</b>", body_bold),
                    Paragraph("<b>Reference / Notes</b>", body_bold),
                    Paragraph("<b>Amount (₹)</b>", body_right_bold),
                ]
            ]

            for p in stay.payments:
                is_refund = p.payment_type == "refund"
                p_date = p.created_at.strftime("%d %b %Y, %I:%M %p")
                ref_text = p.transaction_reference or p.notes or "-"
                amt_str = f"-₹{Number(p.amount):.2f}" if is_refund else f"+₹{Number(p.amount):.2f}"
                amt_color = ACCENT_RED if is_refund else SUCCESS_GREEN

                pay_table_data.append([
                    Paragraph(p_date, body_style),
                    Paragraph(p.payment_type.upper(), body_style),
                    Paragraph(p.payment_method.upper(), body_style),
                    Paragraph(ref_text, body_style),
                    Paragraph(
                        f"<b>{amt_str}</b>",
                        ParagraphStyle("PayAmt", parent=body_right, textColor=amt_color),
                    ),
                ])

            pay_table = Table(pay_table_data, colWidths=[110, 65, 58, 200, 90])
            pay_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), IVORY),
                    ("BOX", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                    ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("TOPPADDING", (0, 0), (-1, -1), 3),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                    ("LEFTPADDING", (0, 0), (-1, -1), 5),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ])
            )
            story.append(KeepTogether([pay_heading, pay_table]))
            story.append(Spacer(1, 12))

        # -------------------------------------------------------------------------
        # 6. SIGN-OFF & FOOTER
        # -------------------------------------------------------------------------
        footer_block = [
            HRFlowable(width="100%", thickness=1, color=SEAFOAM, spaceBefore=4, spaceAfter=6),
            Paragraph(
                "Thank you for visiting Rane's Resort! We look forward to welcoming you back to the coast.",
                ParagraphStyle("Thanks", parent=footer_style, fontName="Helvetica-Bold", textColor=OCEAN_PRIMARY),
            ),
            Spacer(1, 2),
            Paragraph(
                f"For reservations & inquiries: {resort_phone} | {resort_email} | {resort_addr}",
                footer_style,
            ),
            Spacer(1, 2),
            Paragraph(
                "Computer-generated invoice. No physical signature is required.",
                ParagraphStyle("CompGen", parent=footer_style, fontSize=7, textColor=TEXT_MUTED),
            ),
        ]
        story.append(KeepTogether(footer_block))

        # Build document
        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes


def Number(val) -> float:
    """Helper to safely format Decimal to float for string formatting."""
    if isinstance(val, (Decimal, int, float)):
        return float(val)
    try:
        return float(str(val))
    except (ValueError, TypeError):
        return 0.0


pdf_service = PDFInvoiceService()

