import React, { useState, useEffect, useCallback } from 'react';
import {
  BedDouble,
  Receipt,
  User,
  Phone,
  Users,
  Calendar,
  IndianRupee,
  Plus,
  Minus,
  Trash2,
  FileCheck2,
  PlusCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  Search,
  Check,
  Tag,
  CreditCard,
  Printer,
  Sparkles,
  RefreshCw,
  XCircle,
  Clock,
  Ban,
  ArrowUpRight,
  RotateCcw,
  Wallet,
  Percent,
  Download,
  MessageCircle,
  Copy,
} from 'lucide-react';
import Card, { CardHeader } from '../../components/common/Card';
import Button from '../../components/common/Button';
import InputField from '../../components/common/InputField';
import SelectField from '../../components/common/SelectField';
import StatusBadge from '../../components/common/StatusBadge';
import SearchInput from '../../components/common/SearchInput';
import Modal from '../../components/common/Modal';
import roomStayService from '../../services/roomStayService';
import menuService from '../../services/menuService';
import orderService from '../../services/orderService';
import billingService from '../../services/billingService';

export default function NewBillingPage() {
  // Rooms and stay state
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [activeStay, setActiveStay] = useState(null);
  const [isRoomsLoading, setIsRoomsLoading] = useState(true);
  const [isStayLoading, setIsStayLoading] = useState(false);

  // Active tab on right panel: 'orders' or 'payments'
  const [activeLedgerTab, setActiveLedgerTab] = useState('orders');

  // Menu catalog state
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState(['All', 'Breakfast', 'Main Course', 'Snacks', 'Beverages']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [menuSearchQuery, setMenuSearchQuery] = useState('');

  // Pending new order cart (before confirming)
  const [orderCart, setOrderCart] = useState([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Custom charge / custom item modal
  const [isCustomItemModalOpen, setIsCustomItemModalOpen] = useState(false);
  const [customItemForm, setCustomItemForm] = useState({
    name: '',
    price: '',
    quantity: 1,
  });

  // Order item cancellation modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [itemToCancel, setItemToCancel] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isSplitPayment, setIsSplitPayment] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMethod: 'cash',
    transactionReference: '',
    notes: '',
  });
  const [paymentSplits, setPaymentSplits] = useState([
    { amount: '', paymentMethod: 'cash', transactionReference: '', notes: '' },
    { amount: '', paymentMethod: 'upi', transactionReference: '', notes: '' },
  ]);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  // Discount modal state
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountForm, setDiscountForm] = useState({
    discountType: 'fixed',
    discountValue: '',
    reason: '',
  });
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

  // Refund modal state
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundForm, setRefundForm] = useState({
    originalPaymentId: '',
    amount: '',
    paymentMethod: 'cash',
    transactionReference: '',
    reason: '',
  });
  const [isIssuingRefund, setIsIssuingRefund] = useState(false);

  // Final Checkout & Bill Closure modal state
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // WhatsApp Share modal state
  const [whatsAppModalData, setWhatsAppModalData] = useState(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Download PDF Invoice
  const handleDownloadPdf = (stayId, invoiceNumber) => {
    if (!stayId) return;
    const filename = invoiceNumber ? `${invoiceNumber}.pdf` : `Invoice-Stay-${stayId}.pdf`;
    billingService.downloadInvoicePdf(stayId, filename);
  };

  // Open WhatsApp Share Modal
  const handleOpenWhatsAppModal = async (stay) => {
    if (!stay) return;
    const res = await billingService.getWhatsAppShareDetails(stay.id);
    if (res.success && res.data) {
      setWhatsAppModalData(res.data);
      setCopiedMessage(false);
    } else {
      alert(res.error || 'Failed to prepare WhatsApp share details');
    }
  };

  // Copy WhatsApp message to clipboard
  const handleCopyMessage = () => {
    if (whatsAppModalData?.prefilled_message) {
      navigator.clipboard.writeText(whatsAppModalData.prefilled_message);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 3000);
    }
  };

  // New Stay Check-In Form
  const [isCreatingNewStay, setIsCreatingNewStay] = useState(false);
  const [newStayForm, setNewStayForm] = useState({
    guestName: '',
    mobile: '',
    guestCount: 2,
    packageDescription: 'Weekend Beach Retreat Package',
    packageAmount: 3500,
    advancePayment: 1000,
    notes: '',
  });
  const [isSubmittingStay, setIsSubmittingStay] = useState(false);

  // Feedback notifications
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Load rooms and menu on initial mount
  const loadInitialData = useCallback(async () => {
    setIsRoomsLoading(true);
    try {
      const [roomsRes, menuRes, catRes] = await Promise.all([
        roomStayService.getRooms(),
        menuService.getItems({ availableOnly: true }),
        menuService.getCategories(),
      ]);

      if (roomsRes.success && roomsRes.data?.length > 0) {
        setRooms(roomsRes.data);
        const roomWithStay = roomsRes.data.find((r) => r.has_active_stay);
        const defaultRoom = roomWithStay || roomsRes.data[0];
        setSelectedRoomId(defaultRoom.id);
      }

      if (menuRes.success && menuRes.data) {
        setMenuItems(menuRes.data);
      }

      if (catRes.success && catRes.data?.length > 0) {
        setCategories(['All', ...catRes.data.map((c) => c.name)]);
      }
    } catch (err) {
      showNotification('Error loading resort data', 'error');
    } finally {
      setIsRoomsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Load active stay whenever selected room changes
  const loadStayForRoom = useCallback(async (roomId) => {
    if (!roomId) return;
    setIsStayLoading(true);
    try {
      const stayRes = await roomStayService.getActiveStayForRoom(roomId);
      if (stayRes.success && stayRes.data) {
        setActiveStay(stayRes.data);
        setIsCreatingNewStay(false);
      } else {
        setActiveStay(null);
      }
    } catch (err) {
      setActiveStay(null);
    } finally {
      setIsStayLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRoomId) {
      loadStayForRoom(selectedRoomId);
      setOrderCart([]);
    }
  }, [selectedRoomId, loadStayForRoom]);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0] || {};

  // Handle room button click
  const handleSelectRoom = (room) => {
    setSelectedRoomId(room.id);
    setIsCreatingNewStay(false);
    setOrderCart([]);
    setNewStayForm((prev) => ({
      ...prev,
      packageAmount: Number(room.default_package_price) || 3500,
    }));
  };

  // Add catalog item to pending order cart
  const handleAddItemToCart = (item) => {
    const existingIndex = orderCart.findIndex(
      (c) => c.menu_item_id === item.id || c.name === item.name
    );
    if (existingIndex >= 0) {
      const updated = [...orderCart];
      updated[existingIndex].quantity += 1;
      setOrderCart(updated);
    } else {
      setOrderCart([
        ...orderCart,
        {
          menu_item_id: item.id,
          name: item.name,
          category: item.category_name,
          unit_price: Number(item.current_price || item.price),
          quantity: 1,
        },
      ]);
    }
  };

  // Update quantity in pending order cart
  const handleUpdateCartQty = (index, delta) => {
    const updated = [...orderCart];
    const newQty = updated[index].quantity + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index].quantity = newQty;
    }
    setOrderCart(updated);
  };

  // Remove item from pending cart
  const handleRemoveFromCart = (index) => {
    setOrderCart(orderCart.filter((_, i) => i !== index));
  };

  // Add custom charge / item
  const handleAddCustomItem = (e) => {
    e.preventDefault();
    if (!customItemForm.name.trim() || !customItemForm.price) return;

    setOrderCart([
      ...orderCart,
      {
        menu_item_id: null,
        name: customItemForm.name.trim(),
        category: 'Custom Service',
        unit_price: Number(customItemForm.price),
        quantity: Number(customItemForm.quantity) || 1,
      },
    ]);

    setCustomItemForm({ name: '', price: '', quantity: 1 });
    setIsCustomItemModalOpen(false);
    showNotification('Custom charge added to pending order');
  };

  // Confirm and submit order to backend
  const handleConfirmOrder = async () => {
    if (!activeStay) {
      alert('No active stay found for this room');
      return;
    }
    if (orderCart.length === 0) {
      alert('Cart is empty. Select menu items first.');
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const res = await orderService.createOrder({
        stayId: activeStay.id,
        notes: orderNotes,
        items: orderCart,
      });

      if (res.success) {
        showNotification(`Order ${res.data.order_number} confirmed and added to room bill!`);
        setOrderCart([]);
        setOrderNotes('');
        await loadStayForRoom(selectedRoomId);
      } else {
        alert(res.error || 'Failed to place order');
      }
    } catch (err) {
      alert(err.message || 'Error placing order');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Open cancellation modal for ordered item
  const handleOpenCancelModal = (item) => {
    setItemToCancel(item);
    setCancellationReason('');
    setIsCancelModalOpen(true);
  };

  // Submit order item cancellation
  const handleConfirmCancelItem = async () => {
    if (!cancellationReason.trim()) {
      alert('Please enter a cancellation reason for auditing.');
      return;
    }
    if (!itemToCancel) return;

    setIsCancelling(true);
    try {
      const res = await orderService.cancelOrderItem(itemToCancel.id, cancellationReason);
      if (res.success) {
        showNotification(
          `Item "${itemToCancel.item_name_snapshot}" cancelled. Bill total updated.`,
          'warning'
        );
        setIsCancelModalOpen(false);
        setItemToCancel(null);
        setCancellationReason('');
        await loadStayForRoom(selectedRoomId);
      } else {
        alert(res.error || 'Failed to cancel item');
      }
    } catch (err) {
      alert(err.message || 'Error cancelling item');
    } finally {
      setIsCancelling(false);
    }
  };

  // Open Payment Modal
  const handleOpenPaymentModal = (prefillAmount = null) => {
    const defaultAmount = prefillAmount !== null ? prefillAmount : activeStay ? Number(activeStay.balance_due) : 0;
    setIsSplitPayment(false);
    setPaymentForm({
      amount: defaultAmount > 0 ? String(defaultAmount) : '',
      paymentMethod: 'upi',
      transactionReference: '',
      notes: '',
    });
    setPaymentSplits([
      { amount: defaultAmount > 0 ? String(defaultAmount) : '', paymentMethod: 'cash', transactionReference: '', notes: '' },
      { amount: '', paymentMethod: 'upi', transactionReference: '', notes: '' },
    ]);
    setIsPaymentModalOpen(true);
  };

  // Submit Payment (Single or Split)
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!activeStay) return;

    setIsRecordingPayment(true);
    try {
      let res;
      if (isSplitPayment) {
        const validSplits = paymentSplits.filter((s) => Number(s.amount) > 0);
        if (validSplits.length === 0) {
          alert('Please enter at least one split payment with amount > 0');
          setIsRecordingPayment(false);
          return;
        }
        res = await billingService.recordPayment({
          stayId: activeStay.id,
          paymentType: 'regular',
          splits: validSplits,
        });
      } else {
        if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
          alert('Please enter a valid payment amount greater than zero');
          setIsRecordingPayment(false);
          return;
        }
        res = await billingService.recordPayment({
          stayId: activeStay.id,
          amount: paymentForm.amount,
          paymentMethod: paymentForm.paymentMethod,
          paymentType: 'regular',
          transactionReference: paymentForm.transactionReference,
          notes: paymentForm.notes,
        });
      }

      if (res.success) {
        showNotification('Payment recorded successfully! Balance updated.');
        setIsPaymentModalOpen(false);
        setActiveLedgerTab('payments');
        await loadStayForRoom(selectedRoomId);
      } else {
        alert(res.error || 'Failed to record payment');
      }
    } catch (err) {
      alert(err.message || 'Error recording payment');
    } finally {
      setIsRecordingPayment(false);
    }
  };

  // Open Discount Modal
  const handleOpenDiscountModal = () => {
    setDiscountForm({
      discountType: 'fixed',
      discountValue: '',
      reason: '',
    });
    setIsDiscountModalOpen(true);
  };

  // Submit Discount
  const handleApplyDiscount = async (e) => {
    e.preventDefault();
    if (!activeStay) return;
    if (!discountForm.discountValue || Number(discountForm.discountValue) <= 0) {
      alert('Please enter a valid discount value greater than zero');
      return;
    }
    if (!discountForm.reason.trim()) {
      alert('A mandatory reason is required to apply a discount');
      return;
    }

    setIsApplyingDiscount(true);
    try {
      const res = await billingService.applyDiscount({
        stayId: activeStay.id,
        discountType: discountForm.discountType,
        discountValue: discountForm.discountValue,
        reason: discountForm.reason,
      });

      if (res.success) {
        showNotification(`Discount of ₹${Number(res.data.discount_amount).toFixed(2)} applied successfully!`);
        setIsDiscountModalOpen(false);
        await loadStayForRoom(selectedRoomId);
      } else {
        alert(res.error || 'Failed to apply discount');
      }
    } catch (err) {
      alert(err.message || 'Error applying discount');
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  // Open Refund Modal
  const handleOpenRefundModal = (origPayment = null) => {
    setRefundForm({
      originalPaymentId: origPayment ? String(origPayment.id) : '',
      amount: origPayment ? String(origPayment.amount) : '',
      paymentMethod: origPayment ? origPayment.payment_method : 'cash',
      transactionReference: origPayment ? `Refund for Payment #${origPayment.id}` : '',
      reason: '',
    });
    setIsRefundModalOpen(true);
  };

  // Submit Refund
  const handleIssueRefund = async (e) => {
    e.preventDefault();
    if (!activeStay) return;
    if (!refundForm.amount || Number(refundForm.amount) <= 0) {
      alert('Please enter a valid refund amount greater than zero');
      return;
    }
    if (!refundForm.reason.trim()) {
      alert('A mandatory reason is required to issue a refund');
      return;
    }

    setIsIssuingRefund(true);
    try {
      const res = await billingService.recordRefund({
        stayId: activeStay.id,
        originalPaymentId: refundForm.originalPaymentId || null,
        amount: refundForm.amount,
        reason: refundForm.reason,
        paymentMethod: refundForm.paymentMethod,
        transactionReference: refundForm.transactionReference,
      });

      if (res.success) {
        showNotification(`Refund of ₹${Number(res.data.amount).toFixed(2)} issued. Ledger updated.`, 'warning');
        setIsRefundModalOpen(false);
        setActiveLedgerTab('payments');
        await loadStayForRoom(selectedRoomId);
      } else {
        alert(res.error || 'Failed to issue refund');
      }
    } catch (err) {
      alert(err.message || 'Error issuing refund');
    } finally {
      setIsIssuingRefund(false);
    }
  };

  // Open Checkout Modal
  const handleOpenCheckoutModal = () => {
    setCheckoutNotes('');
    setIsCheckoutModalOpen(true);
  };

  // Submit Checkout & Close Stay
  const handleConfirmCheckout = async () => {
    if (!activeStay) return;
    if (Number(activeStay.balance_due) > 0) {
      alert(`Outstanding balance of ₹${Number(activeStay.balance_due).toFixed(2)} must be settled before checkout.`);
      return;
    }

    setIsCheckingOut(true);
    try {
      const res = await billingService.checkoutStay({
        stayId: activeStay.id,
        notes: checkoutNotes,
      });

      if (res.success) {
        showNotification(
          `Checkout complete! Invoice ${res.data.invoice_number} generated. Cottage ${selectedRoom.room_number} is now released.`
        );
        setIsCheckoutModalOpen(false);
        // Refresh rooms list so room occupancy status updates to Vacant
        const updatedRooms = await roomStayService.getRooms();
        if (updatedRooms.success) setRooms(updatedRooms.data);
        await loadStayForRoom(selectedRoom.id);
      } else {
        alert(res.error || 'Failed to checkout stay');
      }
    } catch (err) {
      alert(err.message || 'Error checking out stay');
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Submit check-in / start stay
  const handleCreateStay = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newStayForm.guestName.trim() || !newStayForm.mobile.trim()) {
      alert('Guest name and mobile number are required.');
      return;
    }

    const targetRoomId = selectedRoom.id || selectedRoomId;
    if (!targetRoomId) {
      alert('Please select a cottage room first.');
      return;
    }

    setIsSubmittingStay(true);
    try {
      const res = await roomStayService.createStay({
        roomId: targetRoomId,
        guestName: newStayForm.guestName.trim(),
        mobile: newStayForm.mobile.trim(),
        guestCount: Number(newStayForm.guestCount) || 1,
        packageDescription: newStayForm.packageDescription || 'Standard Stay Package',
        packageAmount: Number(newStayForm.packageAmount) || 0,
        advancePayment: Number(newStayForm.advancePayment) || 0,
        notes: newStayForm.notes || '',
      });

      if (res.success && res.data) {
        setActiveStay(res.data);
        showNotification(`Guest checked into Room ${selectedRoom.room_number || res.data.room_number} successfully!`);
        setIsCreatingNewStay(false);
        setNewStayForm({
          guestName: '',
          mobile: '',
          guestCount: 2,
          packageDescription: 'Standard Stay Package',
          packageAmount: Number(selectedRoom.default_package_price) || 3500,
          advancePayment: 0,
          notes: '',
        });
        const updatedRooms = await roomStayService.getRooms();
        if (updatedRooms.success) setRooms(updatedRooms.data);
      } else {
        alert(res.error || 'Failed to check in guest');
      }
    } catch (err) {
      alert(err.message || 'Error checking in guest');
    } finally {
      setIsSubmittingStay(false);
    }
  };

  // Filtered menu catalog
  const filteredMenuItems = menuItems.filter((item) => {
    const itemCat = item.category_name || item.category || '';
    const matchesCategory = selectedCategory === 'All' || itemCat === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
      itemCat.toLowerCase().includes(menuSearchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const pendingCartTotal = orderCart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  // Compute split total
  const splitTotal = paymentSplits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Title & Room Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-warmgrey-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-muted-400 mb-1">
            <span>Billing</span>
            <span>/</span>
            <span className="text-ocean-800 font-medium">Room Selection & Live Ledger</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-resort font-bold text-ocean-900">
            Room Billing & Settlement
          </h2>
          <p className="text-xs sm:text-sm text-muted-500 mt-0.5">
            Manage room packages, food orders, discounts, multi-channel payments, and checkout closures.
          </p>
        </div>

        {/* Selected Room Status Pill */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-muted-500">Selected:</span>
          <span className="px-3 py-1 rounded-lg bg-ocean-600 text-white text-xs font-bold font-mono">
            {selectedRoom.room_type === 'Villa'
              ? `Villa ${selectedRoom.room_number}${selectedRoom.configuration ? ` (${selectedRoom.configuration})` : ''}`
              : `Room ${selectedRoom.room_number || '...'}`}
          </span>
          <StatusBadge status={activeStay ? 'Occupied' : 'Vacant'} />
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div
          className={`p-3 rounded-xl border flex items-center space-x-2.5 text-xs font-medium animate-fadeIn ${
            notification.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : notification.type === 'error'
              ? 'bg-restrainedred-50 border-restrainedred-200 text-restrainedred-900'
              : 'bg-subtlegreen-50 border-subtlegreen-200 text-subtlegreen-900'
          }`}
        >
          {notification.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          ) : notification.type === 'error' ? (
            <XCircle className="w-4 h-4 text-restrainedred-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-subtlegreen-600 flex-shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* A. Floor-Wise Room Selection Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700">
            Select Room / Villa by Floor
          </label>
          <span className="text-xs text-muted-400">
            {rooms.filter((r) => r.has_active_stay).length} of {rooms.length} Occupied
          </span>
        </div>

        <div className="space-y-4">
          {(() => {
            const floorLabels = { 1: '1st Floor', 2: '2nd Floor', 3: '3rd Floor' };
            const groupedByFloor = rooms.reduce((acc, room) => {
              const floorNum = Number(room.floor) || 1;
              if (!acc[floorNum]) acc[floorNum] = [];
              acc[floorNum].push(room);
              return acc;
            }, {});
            const floorNumbers = Object.keys(groupedByFloor)
              .map(Number)
              .sort((a, b) => a - b);

            return floorNumbers.map((floorNum) => {
              const floorRooms = groupedByFloor[floorNum];
              const floorOccupied = floorRooms.filter((r) => r.has_active_stay).length;
              const floorHeading = floorLabels[floorNum] || `Floor ${floorNum}`;

              return (
                <div key={floorNum} className="space-y-2">
                  <div className="flex items-center justify-between border-b border-warmgrey-200 pb-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ocean-900">
                      {floorHeading}
                    </h3>
                    <span className="text-[11px] text-muted-400">
                      {floorOccupied} of {floorRooms.length} Occupied
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {floorRooms.map((room) => {
                      const isSelected = room.id === selectedRoomId;
                      const isOccupied = room.has_active_stay;
                      const isVilla = room.room_type === 'Villa' || room.room_number === '301';
                      const villaLabel = room.configuration ? `${room.configuration} Villa` : '4 BHK Villa';

                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => handleSelectRoom(room)}
                          className={`flex flex-col p-3 rounded-xl border text-left transition-all relative ${
                            isSelected
                              ? 'bg-ocean-600 text-white border-ocean-700 shadow-md ring-2 ring-ocean-500/30'
                              : 'bg-white hover:bg-sand-50/70 border-warmgrey-300 text-charcoal-800'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-base font-bold font-mono ${isSelected ? 'text-white' : 'text-ocean-900'}`}>
                              {isVilla ? `Villa ${room.room_number}` : `Room ${room.room_number}`}
                            </span>
                            <span
                              className={`w-2.5 h-2.5 rounded-full ${
                                isOccupied ? 'bg-amber-400 ring-2 ring-amber-200' : 'bg-seafoam-400'
                              }`}
                              title={isOccupied ? 'Occupied' : 'Vacant'}
                            />
                          </div>

                          <span
                            className={`text-[11px] truncate block ${
                              isSelected
                                ? 'text-sand-200'
                                : isVilla
                                ? 'text-ocean-700 font-semibold'
                                : 'text-muted-500'
                            }`}
                          >
                            {isVilla ? villaLabel : room.notes || 'Deluxe Room'}
                          </span>

                          <div className="mt-2 flex items-center justify-between text-[10px]">
                            <span
                              className={`px-1.5 py-0.5 rounded font-medium ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : isOccupied
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-sand-100 text-driftwood-600'
                              }`}
                            >
                              {isOccupied ? 'Occupied' : 'Vacant'}
                            </span>
                            <span className={isSelected ? 'text-sand-100' : 'text-muted-400 font-mono'}>
                              ₹{Number(room.default_package_price).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* B. Active Bill Preview vs. Vacant Room Flow */}
      {isStayLoading ? (
        <Card className="py-12 text-center text-muted-400">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-ocean-600" />
          <p className="text-xs">Loading cottage stay and billing ledger...</p>
        </Card>
      ) : activeStay ? (
        /* ================= EXISTING ACTIVE BILL WORKFLOW ================= */
        <div className="space-y-6">
          {/* Active Bill Guest Banner */}
          <Card className="bg-sand-50/60 border-warmgrey-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="w-12 h-12 rounded-xl bg-ocean-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-resort font-bold text-ocean-900">
                      {activeStay.guest_name || 'Guest'}
                    </h3>
                    <StatusBadge status="Active Bill" variant="occupied" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-500 mt-1">
                    <span className="flex items-center">
                      <BedDouble className="w-3.5 h-3.5 mr-1 text-driftwood-500" />
                      Cottage {activeStay.room_number || selectedRoom.room_number}
                    </span>
                    <span className="flex items-center">
                      <Phone className="w-3.5 h-3.5 mr-1 text-driftwood-500" />
                      {activeStay.guest_mobile}
                    </span>
                    <span className="flex items-center">
                      <Users className="w-3.5 h-3.5 mr-1 text-driftwood-500" />
                      {activeStay.number_of_guests} Guests
                    </span>
                    <span className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-driftwood-500" />
                      Check-in: {new Date(activeStay.check_in_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Running Balance Quick Preview */}
              <div className="flex items-center space-x-4 bg-white p-3 rounded-xl border border-warmgrey-200">
                <div className="text-right">
                  <span className="text-[10px] uppercase font-semibold text-muted-400 block">
                    Remaining Balance Due
                  </span>
                  <span
                    className={`text-xl font-bold font-mono ${
                      Number(activeStay.balance_due) === 0 ? 'text-subtlegreen-700' : 'text-ocean-900'
                    }`}
                  >
                    ₹{Number(activeStay.balance_due).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="h-8 w-px bg-warmgrey-200" />
                <div className="text-left text-xs text-muted-500 font-mono">
                  <p>Bill: ₹{Number(activeStay.total_amount).toLocaleString('en-IN')}</p>
                  <p>Paid: ₹{Number(activeStay.amount_paid).toLocaleString('en-IN')}</p>
                  {Number(activeStay.discount_amount) > 0 && (
                    <p className="text-subtlegreen-700">Disc: -₹{Number(activeStay.discount_amount).toLocaleString('en-IN')}</p>
                  )}
                </div>
              </div>
            </div>

            {activeStay.notes && (
              <div className="mt-3 pt-3 border-t border-warmgrey-200 text-xs text-driftwood-600 flex items-center">
                <span className="font-semibold mr-1.5">Stay Notes:</span>
                <span>{activeStay.notes}</span>
              </div>
            )}
          </Card>

          {/* D. Running Bill Interface: 2 Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Food Ordering Catalog & Pending Cart (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              <Card>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-warmgrey-200 gap-2.5">
                  <div>
                    <h3 className="font-resort font-bold text-base text-ocean-900">
                      Food & Beverage Catalog
                    </h3>
                    <p className="text-xs text-muted-500">
                      Select items or add custom room service charges to the running bill
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="xs"
                      icon={PlusCircle}
                      onClick={() => setIsCustomItemModalOpen(true)}
                    >
                      Custom Charge
                    </Button>
                    <div className="w-full sm:w-44">
                      <SearchInput
                        size="sm"
                        placeholder="Search menu..."
                        value={menuSearchQuery}
                        onChange={(e) => setMenuSearchQuery(e.target.value)}
                        onClear={() => setMenuSearchQuery('')}
                      />
                    </div>
                  </div>
                </div>

                {/* Category Pills */}
                <div className="py-2.5 flex items-center space-x-1.5 overflow-x-auto border-b border-warmgrey-100">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`whitespace-nowrap px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        selectedCategory === cat
                          ? 'bg-ocean-600 text-white'
                          : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Text-Only Food Item List */}
                <div className="mt-3 divide-y divide-warmgrey-100 max-h-[300px] overflow-y-auto">
                  {filteredMenuItems.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-400">
                      No menu items available matching "{menuSearchQuery}"
                    </div>
                  ) : (
                    filteredMenuItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex items-center justify-between hover:bg-sand-50/50 px-2 rounded-lg transition-colors"
                      >
                        <div className="pr-4">
                          <p className="text-sm font-semibold text-charcoal-900 leading-tight">
                            {item.name}
                          </p>
                          <span className="text-[11px] text-muted-400 block mt-0.5">
                            {item.category_name} {item.description ? `• ${item.description}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center space-x-3 flex-shrink-0">
                          <span className="text-sm font-bold text-ocean-900 font-mono">
                            ₹{Number(item.current_price || item.price).toFixed(2)}
                          </span>
                          <Button
                            variant="secondary"
                            size="xs"
                            icon={Plus}
                            onClick={() => handleAddItemToCart(item)}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              {/* Pending Order Summary & Confirmation Box */}
              {orderCart.length > 0 && (
                <Card className="border-ocean-300 bg-sand-50/40">
                  <div className="flex items-center justify-between pb-2 border-b border-warmgrey-200">
                    <div className="flex items-center space-x-2">
                      <Receipt className="w-4 h-4 text-ocean-700" />
                      <h4 className="text-sm font-bold text-ocean-900">
                        New Order Cart ({orderCart.length} item{orderCart.length > 1 ? 's' : ''})
                      </h4>
                    </div>
                    <span className="text-xs font-mono font-bold text-ocean-900">
                      Total: ₹{pendingCartTotal.toFixed(2)}
                    </span>
                  </div>

                  <div className="py-2 divide-y divide-warmgrey-100 max-h-[180px] overflow-y-auto">
                    {orderCart.map((cartItem, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between text-xs">
                        <div className="pr-2 flex-1">
                          <span className="font-semibold text-charcoal-900 block">
                            {cartItem.name}
                          </span>
                          <span className="text-[10px] text-muted-500 font-mono">
                            ₹{cartItem.unit_price.toFixed(2)} each
                          </span>
                        </div>

                        <div className="flex items-center space-x-2 mr-3">
                          <button
                            type="button"
                            onClick={() => handleUpdateCartQty(idx, -1)}
                            className="p-1 rounded bg-sand-200 hover:bg-sand-300 text-charcoal-800"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold font-mono">
                            {cartItem.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateCartQty(idx, 1)}
                            className="p-1 rounded bg-sand-200 hover:bg-sand-300 text-charcoal-800"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="font-bold font-mono text-ocean-900 w-16 text-right mr-2">
                          ₹{(cartItem.unit_price * cartItem.quantity).toFixed(2)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(idx)}
                          className="text-muted-400 hover:text-restrainedred-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 pt-2 border-t border-warmgrey-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Special kitchen notes / delivery instructions..."
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="text-xs px-2.5 py-1.5 rounded-lg border border-warmgrey-300 flex-1"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Check}
                      disabled={isSubmittingOrder}
                      onClick={handleConfirmOrder}
                    >
                      {isSubmittingOrder ? 'Adding...' : 'Confirm Order to Bill'}
                    </Button>
                  </div>
                </Card>
              )}
            </div>

            {/* Right Column: Running Bill, Ledger Actions & History (5 Cols) */}
            <div className="lg:col-span-5 space-y-4">
              {/* Running Ledger Card */}
              <Card>
                <div className="flex items-center justify-between pb-3 border-b border-warmgrey-200">
                  <div>
                    <h3 className="font-resort font-bold text-base text-ocean-900">
                      Running Bill Summary
                    </h3>
                    <p className="text-xs text-muted-500">
                      Live ledger for Cottage {activeStay.room_number || selectedRoom.room_number}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={RefreshCw}
                    onClick={() => loadStayForRoom(selectedRoomId)}
                  >
                    Refresh
                  </Button>
                </div>

                {/* Ledger Breakdown */}
                <div className="py-2.5 space-y-2 text-xs">
                  <div className="flex justify-between text-charcoal-800">
                    <span>Room Package ({activeStay.package_description || 'Base Rate'})</span>
                    <span className="font-mono font-semibold">
                      ₹{Number(activeStay.package_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex justify-between text-charcoal-800">
                    <span>Food & Beverage (Active Items)</span>
                    <span className="font-mono font-semibold">
                      +₹{Number(activeStay.food_total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {Number(activeStay.tax_amount) > 0 && (
                    <div className="flex justify-between text-muted-500">
                      <span>Taxes</span>
                      <span className="font-mono">
                        +₹{Number(activeStay.tax_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {/* Discounts Line & Details */}
                  <div className="flex justify-between items-center text-subtlegreen-700">
                    <span className="flex items-center space-x-1">
                      <span>Discounts Applied</span>
                      {Number(activeStay.discount_amount) === 0 && (
                        <button
                          type="button"
                          onClick={handleOpenDiscountModal}
                          className="text-[10px] text-ocean-700 underline font-medium hover:text-ocean-900"
                        >
                          (Add)
                        </button>
                      )}
                    </span>
                    <span className="font-mono font-semibold">
                      -₹{Number(activeStay.discount_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* List applied discounts */}
                  {activeStay.discounts && activeStay.discounts.length > 0 && (
                    <div className="pl-3 space-y-1 text-[11px] text-subtlegreen-800 border-l-2 border-subtlegreen-200">
                      {activeStay.discounts.map((d) => (
                        <div key={d.id} className="flex justify-between">
                          <span>
                            • {d.reason} ({d.discount_type === 'percentage' ? `${d.discount_value}%` : 'Fixed'})
                          </span>
                          <span className="font-mono">-₹{Number(d.discount_amount).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-warmgrey-100 flex justify-between font-semibold text-charcoal-900">
                    <span>Net Bill Total:</span>
                    <span className="font-mono">
                      ₹{Number(activeStay.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Payments & Refunds */}
                  <div className="flex justify-between text-muted-500">
                    <span>Total Payments Received</span>
                    <span className="font-mono text-ocean-800">
                      -₹{Number(activeStay.amount_paid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {Number(activeStay.total_refunded) > 0 && (
                    <div className="flex justify-between text-amber-700 text-[11px]">
                      <span>Total Refunds Issued</span>
                      <span className="font-mono">
                        +₹{Number(activeStay.total_refunded).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  {/* Remaining Balance Due */}
                  <div className="pt-3 border-t border-warmgrey-200 flex justify-between items-baseline">
                    <div>
                      <span className="font-bold text-sm text-ocean-900 block">Remaining Balance:</span>
                      {Number(activeStay.balance_due) === 0 ? (
                        <span className="text-[10px] text-subtlegreen-700 font-semibold flex items-center">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Fully Settled
                        </span>
                      ) : (
                        <span className="text-[10px] text-amber-700 font-medium">Pending Settlement</span>
                      )}
                    </div>
                    <span
                      className={`font-bold text-2xl font-mono ${
                        Number(activeStay.balance_due) === 0 ? 'text-subtlegreen-700' : 'text-ocean-900'
                      }`}
                    >
                      ₹{Number(activeStay.balance_due).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Primary Billing Action Buttons */}
                <div className="mt-4 pt-3 border-t border-warmgrey-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Wallet}
                      onClick={() => handleOpenPaymentModal()}
                    >
                      Record Payment
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Tag}
                      onClick={handleOpenDiscountModal}
                    >
                      Add Discount
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="secondary"
                      size="xs"
                      icon={RotateCcw}
                      onClick={() => handleOpenRefundModal()}
                      disabled={Number(activeStay.amount_paid) <= 0}
                    >
                      Issue Refund
                    </Button>
                    <Button
                      variant={Number(activeStay.balance_due) === 0 ? 'primary' : 'outline'}
                      size="xs"
                      icon={FileCheck2}
                      onClick={handleOpenCheckoutModal}
                    >
                      {Number(activeStay.balance_due) === 0 ? 'Checkout Stay' : 'Checkout Review'}
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-warmgrey-100">
                    <Button
                      variant="outline"
                      size="xs"
                      icon={Download}
                      onClick={() => handleDownloadPdf(activeStay.id, activeStay.invoice_number)}
                    >
                      Download PDF
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      icon={MessageCircle}
                      onClick={() => handleOpenWhatsAppModal(activeStay)}
                    >
                      WhatsApp Share
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Toggleable Tabs: Orders History vs. Payment History */}
              <Card>
                <div className="flex items-center justify-between pb-2 border-b border-warmgrey-200">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setActiveLedgerTab('orders')}
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors ${
                        activeLedgerTab === 'orders'
                          ? 'bg-ocean-600 text-white'
                          : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                      }`}
                    >
                      Food Orders ({activeStay.orders?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLedgerTab('payments')}
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors ${
                        activeLedgerTab === 'payments'
                          ? 'bg-ocean-600 text-white'
                          : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                      }`}
                    >
                      Payments ({activeStay.payments?.length || 0})
                    </button>
                  </div>
                </div>

                {activeLedgerTab === 'orders' ? (
                  /* Food Orders List */
                  <div className="mt-2 divide-y divide-warmgrey-200 max-h-[340px] overflow-y-auto">
                    {!activeStay.orders || activeStay.orders.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-400">
                        No orders placed for this stay yet
                      </div>
                    ) : (
                      activeStay.orders.map((order) => (
                        <div key={order.id} className="py-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold font-mono text-ocean-900">
                                {order.order_number}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                  order.status === 'cancelled'
                                    ? 'bg-restrainedred-50 text-restrainedred-700'
                                    : 'bg-sand-100 text-charcoal-700'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>
                            <span className="text-[10px] text-muted-400">
                              {new Date(order.created_at).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          {order.notes && (
                            <p className="text-[11px] text-driftwood-600 italic">
                              Note: {order.notes}
                            </p>
                          )}

                          <div className="space-y-1.5 pl-2 border-l-2 border-warmgrey-200">
                            {order.items.map((item) => {
                              const isCancelled = item.status === 'cancelled';
                              return (
                                <div
                                  key={item.id}
                                  className={`flex items-start justify-between text-xs py-1 rounded px-1.5 ${
                                    isCancelled ? 'bg-warmgrey-100/60 opacity-70' : 'hover:bg-sand-50/50'
                                  }`}
                                >
                                  <div className="flex-1 pr-2">
                                    <div className="flex items-center space-x-2">
                                      <span
                                        className={`font-medium ${
                                          isCancelled
                                            ? 'line-through text-muted-400'
                                            : 'text-charcoal-800'
                                        }`}
                                      >
                                        {item.item_name_snapshot}
                                      </span>
                                      {isCancelled && (
                                        <span className="text-[9px] px-1 py-0.2 bg-restrainedred-100 text-restrainedred-700 rounded font-semibold">
                                          Cancelled
                                        </span>
                                      )}
                                    </div>

                                    <span className="text-[10px] text-muted-400 font-mono block">
                                      {item.quantity} × ₹{Number(item.unit_price_snapshot).toFixed(2)}
                                    </span>

                                    {isCancelled && item.cancellation_reason && (
                                      <span className="text-[10px] text-restrainedred-600 block mt-0.5">
                                        Reason: {item.cancellation_reason}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center space-x-2">
                                    <span
                                      className={`font-mono font-bold ${
                                        isCancelled
                                          ? 'line-through text-muted-400'
                                          : 'text-ocean-900'
                                      }`}
                                    >
                                      ₹{Number(item.line_total).toFixed(2)}
                                    </span>

                                    {!isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCancelModal(item)}
                                        className="text-muted-400 hover:text-restrainedred-600 p-0.5 rounded transition-colors"
                                        title="Cancel this order item"
                                      >
                                        <Ban className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  /* Payments & Refunds Transaction History */
                  <div className="mt-2 divide-y divide-warmgrey-200 max-h-[340px] overflow-y-auto">
                    {!activeStay.payments || activeStay.payments.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-400">
                        No payments recorded for this stay yet
                      </div>
                    ) : (
                      activeStay.payments.map((p) => {
                        const isRefund = p.payment_type === 'refund';
                        return (
                          <div key={p.id} className="py-2.5 flex items-start justify-between text-xs">
                            <div className="flex-1 pr-2">
                              <div className="flex items-center space-x-2">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                                    isRefund
                                      ? 'bg-amber-100 text-amber-800'
                                      : p.payment_type === 'advance'
                                      ? 'bg-seafoam-100 text-ocean-900'
                                      : 'bg-subtlegreen-100 text-subtlegreen-800'
                                  }`}
                                >
                                  {p.payment_type}
                                </span>
                                <span className="font-semibold text-charcoal-900 uppercase">
                                  {p.payment_method}
                                </span>
                              </div>

                              <div className="text-[11px] text-muted-500 mt-1">
                                <span>{new Date(p.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                                {p.transaction_reference && (
                                  <span className="block font-mono text-[10px] text-muted-400">
                                    Ref: {p.transaction_reference}
                                  </span>
                                )}
                                {p.notes && (
                                  <span className="block italic text-[10px] text-driftwood-700">
                                    Note: {p.notes}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-right">
                              <span
                                className={`font-mono font-bold block ${
                                  isRefund ? 'text-amber-800' : 'text-subtlegreen-800'
                                }`}
                              >
                                {isRefund ? '-' : '+'}₹{Number(p.amount).toFixed(2)}
                              </span>

                              {!isRefund && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRefundModal(p)}
                                  className="text-[10px] text-ocean-700 hover:text-ocean-900 underline mt-1"
                                >
                                  Refund this
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      ) : (
        /* ================= VACANT ROOM WORKFLOW ================= */
        <div className="max-w-2xl mx-auto space-y-6">
          {!isCreatingNewStay ? (
            <Card className="text-center py-10 px-6">
              <div className="w-16 h-16 rounded-2xl bg-seafoam-50 text-ocean-700 flex items-center justify-center mx-auto mb-4 border border-seafoam-200">
                <BedDouble className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-resort font-bold text-ocean-900 mb-1">
                Room {selectedRoom.room_number} is Vacant
              </h3>
              <p className="text-xs sm:text-sm text-muted-500 max-w-md mx-auto mb-6">
                There is currently no active stay or running bill recorded for Cottage {selectedRoom.room_number}.
                Register a guest arrival to start an active bill, record advance payments, and allow food orders.
              </p>
              <Button
                variant="primary"
                size="md"
                icon={PlusCircle}
                onClick={() => setIsCreatingNewStay(true)}
              >
                Register Guest Arrival
              </Button>
            </Card>
          ) : (
            <Card>
              <div className="flex items-center justify-between pb-3 border-b border-warmgrey-200 mb-4">
                <div>
                  <h3 className="text-lg font-resort font-bold text-ocean-900">
                    Check-in Guest for Cottage {selectedRoom.room_number}
                  </h3>
                  <p className="text-xs text-muted-500">
                    Establishes the running bill ledger and allows food ordering
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsCreatingNewStay(false)}
                >
                  Cancel
                </Button>
              </div>

              <form onSubmit={handleCreateStay} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="Primary Guest Full Name"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={newStayForm.guestName}
                    onChange={(e) =>
                      setNewStayForm({ ...newStayForm, guestName: e.target.value })
                    }
                  />

                  <InputField
                    label="Mobile Number"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={newStayForm.mobile}
                    onChange={(e) =>
                      setNewStayForm({ ...newStayForm, mobile: e.target.value })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <InputField
                    label="Number of Guests"
                    type="number"
                    min="1"
                    required
                    value={newStayForm.guestCount}
                    onChange={(e) =>
                      setNewStayForm({ ...newStayForm, guestCount: e.target.value })
                    }
                  />

                  <InputField
                    label="Package Amount (₹)"
                    type="number"
                    min="0"
                    required
                    value={newStayForm.packageAmount}
                    onChange={(e) =>
                      setNewStayForm({ ...newStayForm, packageAmount: e.target.value })
                    }
                  />

                  <InputField
                    label="Advance Payment (₹)"
                    type="number"
                    min="0"
                    value={newStayForm.advancePayment}
                    onChange={(e) =>
                      setNewStayForm({ ...newStayForm, advancePayment: e.target.value })
                    }
                  />
                </div>

                <InputField
                  label="Package Description / Plan"
                  placeholder="e.g. Weekend Stay Package with Complimentary Breakfast"
                  value={newStayForm.packageDescription}
                  onChange={(e) =>
                    setNewStayForm({ ...newStayForm, packageDescription: e.target.value })
                  }
                />

                <InputField
                  label="Stay Notes / Special Requests"
                  placeholder="e.g. Late checkout requested, extra blanket provided"
                  value={newStayForm.notes}
                  onChange={(e) =>
                    setNewStayForm({ ...newStayForm, notes: e.target.value })
                  }
                />

                <div className="pt-3 border-t border-warmgrey-200 flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsCreatingNewStay(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={Check}
                    disabled={isSubmittingStay}
                    onClick={handleCreateStay}
                  >
                    {isSubmittingStay ? 'Checking In...' : 'Confirm Check-in & Open Bill'}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Record Payment"
        subtitle={`Record guest payment for Cottage ${activeStay?.room_number || selectedRoom.room_number}`}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsPaymentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Check}
              disabled={isRecordingPayment}
              onClick={handleRecordPayment}
            >
              {isRecordingPayment ? 'Recording...' : 'Confirm Payment'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-sand-50 border border-warmgrey-200">
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-500 block">Remaining Due</span>
              <span className="text-lg font-mono font-bold text-ocean-900">
                ₹{Number(activeStay?.balance_due || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setIsSplitPayment(!isSplitPayment)}
                className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                  isSplitPayment
                    ? 'bg-ocean-600 text-white border-ocean-700'
                    : 'bg-white text-charcoal-700 border-warmgrey-300 hover:bg-sand-100'
                }`}
              >
                {isSplitPayment ? '✓ Split Payment Mode' : 'Enable Split Payment'}
              </button>
            </div>
          </div>

          {!isSplitPayment ? (
            /* Single Payment Form */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Amount (₹)"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="e.g. 2500"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                />

                <SelectField
                  label="Payment Method"
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                  options={[
                    { value: 'cash', label: 'Cash' },
                    { value: 'upi', label: 'UPI / QR Code' },
                    { value: 'card', label: 'Card (Debit / Credit)' },
                  ]}
                />
              </div>

              <InputField
                label="Transaction Reference / UPI ID"
                placeholder="e.g. UPI/2026/0912 or Card Auth Code"
                value={paymentForm.transactionReference}
                onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
              />

              <InputField
                label="Notes (Optional)"
                placeholder="e.g. Paid by brother at reception"
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              />
            </div>
          ) : (
            /* Split Payment Multi-Row Form */
            <div className="space-y-3">
              <p className="text-xs text-muted-500">
                Split settlement across multiple payment channels:
              </p>

              {paymentSplits.map((split, idx) => (
                <div key={idx} className="p-2.5 rounded-lg border border-warmgrey-200 bg-sand-50/40 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-ocean-900">
                    <span>Split #{idx + 1}</span>
                    {paymentSplits.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPaymentSplits(paymentSplits.filter((_, i) => i !== idx))}
                        className="text-restrainedred-600 hover:underline text-[10px]"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <InputField
                      label="Amount (₹)"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={split.amount}
                      onChange={(e) => {
                        const updated = [...paymentSplits];
                        updated[idx].amount = e.target.value;
                        setPaymentSplits(updated);
                      }}
                    />

                    <SelectField
                      label="Method"
                      value={split.paymentMethod}
                      onChange={(e) => {
                        const updated = [...paymentSplits];
                        updated[idx].paymentMethod = e.target.value;
                        setPaymentSplits(updated);
                      }}
                      options={[
                        { value: 'cash', label: 'Cash' },
                        { value: 'upi', label: 'UPI' },
                        { value: 'card', label: 'Card' },
                      ]}
                    />
                  </div>

                  <InputField
                    label="Ref / Notes (Optional)"
                    placeholder="e.g. Transaction ID"
                    value={split.transactionReference}
                    onChange={(e) => {
                      const updated = [...paymentSplits];
                      updated[idx].transactionReference = e.target.value;
                      setPaymentSplits(updated);
                    }}
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-1">
                <Button
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() =>
                    setPaymentSplits([
                      ...paymentSplits,
                      { amount: '', paymentMethod: 'upi', transactionReference: '', notes: '' },
                    ])
                  }
                >
                  Add Another Split
                </Button>

                <span className="text-xs font-mono font-bold text-ocean-900">
                  Total Split: ₹{splitTotal.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Discount Modal */}
      <Modal
        isOpen={isDiscountModalOpen}
        onClose={() => setIsDiscountModalOpen(false)}
        title="Apply Discount"
        subtitle={`Add fixed amount or percentage discount to Cottage ${activeStay?.room_number || selectedRoom.room_number}`}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsDiscountModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Check}
              disabled={isApplyingDiscount}
              onClick={handleApplyDiscount}
            >
              {isApplyingDiscount ? 'Applying...' : 'Apply Discount'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleApplyDiscount} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Discount Type"
              value={discountForm.discountType}
              onChange={(e) => setDiscountForm({ ...discountForm, discountType: e.target.value })}
              options={[
                { value: 'fixed', label: 'Fixed Amount (₹)' },
                { value: 'percentage', label: 'Percentage (%)' },
              ]}
            />

            <InputField
              label={discountForm.discountType === 'percentage' ? 'Percentage (%)' : 'Amount (₹)'}
              type="number"
              min="0.01"
              step="0.01"
              max={discountForm.discountType === 'percentage' ? '100' : undefined}
              required
              placeholder={discountForm.discountType === 'percentage' ? 'e.g. 10' : 'e.g. 500'}
              value={discountForm.discountValue}
              onChange={(e) => setDiscountForm({ ...discountForm, discountValue: e.target.value })}
            />
          </div>

          <InputField
            label="Mandatory Reason"
            required
            placeholder="e.g. VIP Courtesy, Festival Special, Compensation for AC Issue"
            value={discountForm.reason}
            onChange={(e) => setDiscountForm({ ...discountForm, reason: e.target.value })}
          />

          <p className="text-[11px] text-muted-400">
            Note: Discounts cannot exceed the total subtotal of the bill and are logged with the specified audit reason.
          </p>
        </form>
      </Modal>

      {/* Issue Refund Modal */}
      <Modal
        isOpen={isRefundModalOpen}
        onClose={() => setIsRefundModalOpen(false)}
        title="Issue Refund"
        subtitle="Audited refund against previously recorded payments"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsRefundModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={RotateCcw}
              disabled={isIssuingRefund}
              onClick={handleIssueRefund}
            >
              {isIssuingRefund ? 'Issuing Refund...' : 'Confirm Refund'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleIssueRefund} className="space-y-4">
          <div className="p-3 rounded-lg bg-sand-100 text-xs">
            <span className="text-muted-500 block">Total Net Payments Available to Refund:</span>
            <span className="text-base font-mono font-bold text-ocean-900">
              ₹{Number(activeStay?.amount_paid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Refund Amount (₹)"
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="e.g. 500"
              value={refundForm.amount}
              onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
            />

            <SelectField
              label="Refund Method"
              value={refundForm.paymentMethod}
              onChange={(e) => setRefundForm({ ...refundForm, paymentMethod: e.target.value })}
              options={[
                { value: 'cash', label: 'Cash' },
                { value: 'upi', label: 'UPI' },
                { value: 'card', label: 'Card Refund' },
              ]}
            />
          </div>

          <InputField
            label="Mandatory Refund Reason"
            required
            placeholder="e.g. Advance deposit returned on early departure"
            value={refundForm.reason}
            onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
          />

          <InputField
            label="Reference (Optional)"
            placeholder="e.g. UPI Refund Txn ID"
            value={refundForm.transactionReference}
            onChange={(e) => setRefundForm({ ...refundForm, transactionReference: e.target.value })}
          />
        </form>
      </Modal>

      {/* Checkout & Bill Closure Review Modal */}
      <Modal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        title="Final Bill Review & Checkout"
        subtitle={`Close ledger and release Cottage ${activeStay?.room_number || selectedRoom.room_number}`}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsCheckoutModalOpen(false)}
            >
              Close
            </Button>
            {Number(activeStay?.balance_due || 0) === 0 ? (
              <Button
                variant="primary"
                size="sm"
                icon={FileCheck2}
                disabled={isCheckingOut}
                onClick={handleConfirmCheckout}
              >
                {isCheckingOut ? 'Checking Out...' : 'Confirm Checkout & Release Cottage'}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                icon={Wallet}
                onClick={() => {
                  setIsCheckoutModalOpen(false);
                  handleOpenPaymentModal(Number(activeStay.balance_due));
                }}
              >
                Pay Outstanding Balance (₹{Number(activeStay?.balance_due || 0).toFixed(2)})
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {/* Bill Summary Statement */}
          <div className="p-4 rounded-xl border border-warmgrey-200 bg-sand-50/60 space-y-2 text-xs">
            <div className="flex justify-between text-muted-600">
              <span>Room Package ({activeStay?.package_description || 'Agreed Rate'})</span>
              <span className="font-mono">₹{Number(activeStay?.package_amount || 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-muted-600">
              <span>Food & Beverage Orders</span>
              <span className="font-mono">+₹{Number(activeStay?.food_total || 0).toFixed(2)}</span>
            </div>

            {Number(activeStay?.discount_amount || 0) > 0 && (
              <div className="flex justify-between text-subtlegreen-700">
                <span>Discounts Applied</span>
                <span className="font-mono">-₹{Number(activeStay?.discount_amount || 0).toFixed(2)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-warmgrey-200 flex justify-between font-bold text-charcoal-900">
              <span>Total Billable Amount</span>
              <span className="font-mono">₹{Number(activeStay?.total_amount || 0).toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-muted-600">
              <span>Total Payments Received (Net of refunds)</span>
              <span className="font-mono">-₹{Number(activeStay?.amount_paid || 0).toFixed(2)}</span>
            </div>

            <div className="pt-2 border-t border-warmgrey-200 flex justify-between items-baseline font-bold text-sm">
              <span>Outstanding Balance Due:</span>
              <span
                className={`font-mono text-xl ${
                  Number(activeStay?.balance_due || 0) === 0 ? 'text-subtlegreen-700' : 'text-restrainedred-700'
                }`}
              >
                ₹{Number(activeStay?.balance_due || 0).toFixed(2)}
              </span>
            </div>
          </div>

          {Number(activeStay?.balance_due || 0) > 0 ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                Checkout is locked until the remaining balance of ₹
                {Number(activeStay?.balance_due || 0).toFixed(2)} is settled in full.
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-subtlegreen-50 border border-subtlegreen-200 text-subtlegreen-900 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-subtlegreen-600 flex-shrink-0" />
              <span>
                Bill is fully settled. Confirming will generate the official invoice and release Cottage{' '}
                {selectedRoom.room_number} for new guest arrivals.
              </span>
            </div>
          )}

          <InputField
            label="Checkout Notes (Optional)"
            placeholder="e.g. Guest left keys at counter, requested invoice on WhatsApp"
            value={checkoutNotes}
            onChange={(e) => setCheckoutNotes(e.target.value)}
          />
        </div>
      </Modal>

      {/* Custom Item / Custom Charge Modal */}
      <Modal
        isOpen={isCustomItemModalOpen}
        onClose={() => setIsCustomItemModalOpen(false)}
        title="Add Custom Charge / Item"
        subtitle="Manually add off-menu items, extra bed, or special services to this order"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsCustomItemModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={handleAddCustomItem}
            >
              Add to Order
            </Button>
          </>
        }
      >
        <form onSubmit={handleAddCustomItem} className="space-y-4">
          <InputField
            label="Custom Item / Service Name"
            required
            placeholder="e.g. Extra Bed / Laundry / Special Seafood Platter"
            value={customItemForm.name}
            onChange={(e) => setCustomItemForm({ ...customItemForm, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="Unit Price (₹)"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="e.g. 500"
              value={customItemForm.price}
              onChange={(e) => setCustomItemForm({ ...customItemForm, price: e.target.value })}
            />

            <InputField
              label="Quantity"
              type="number"
              min="1"
              required
              value={customItemForm.quantity}
              onChange={(e) => setCustomItemForm({ ...customItemForm, quantity: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Mandatory Cancellation Reason Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => {
          setIsCancelModalOpen(false);
          setItemToCancel(null);
        }}
        title="Cancel Order Item"
        subtitle="Audited cancellation: item remains stored permanently but will be removed from the running total"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsCancelModalOpen(false);
                setItemToCancel(null);
              }}
            >
              Keep Item
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={Ban}
              disabled={isCancelling || !cancellationReason.trim()}
              onClick={handleConfirmCancelItem}
            >
              {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {itemToCancel && (
            <div className="p-3 rounded-lg bg-sand-100/60 text-xs text-charcoal-800">
              <p className="font-semibold text-ocean-900">
                Item: {itemToCancel.item_name_snapshot}
              </p>
              <p className="font-mono text-muted-500 mt-0.5">
                Qty: {itemToCancel.quantity} • Total to deduct: ₹{Number(itemToCancel.line_total).toFixed(2)}
              </p>
            </div>
          )}

          <InputField
            label="Mandatory Cancellation Reason"
            required
            placeholder="e.g. Guest changed mind, kitchen out of stock, ordered by mistake"
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
          />

          <p className="text-[11px] text-muted-400">
            Note: This action is permanent and audited. The item record will be preserved with your reason for bookkeeping integrity.
          </p>
        </div>
      </Modal>

      {/* WhatsApp Sharing Modal */}
      {whatsAppModalData && (
        <Modal
          isOpen={Boolean(whatsAppModalData)}
          onClose={() => setWhatsAppModalData(null)}
          title="Share Invoice via WhatsApp"
          subtitle={`Send bill confirmation to ${whatsAppModalData.guest_name}`}
          maxWidth="max-w-lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => handleDownloadPdf(whatsAppModalData.stay_id, whatsAppModalData.invoice_number)}
              >
                Download PDF
              </Button>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={copiedMessage ? Check : Copy}
                  onClick={handleCopyMessage}
                >
                  {copiedMessage ? 'Copied' : 'Copy Text'}
                </Button>
                <a
                  href={whatsAppModalData.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold text-white bg-subtlegreen-600 hover:bg-subtlegreen-700 shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4 mr-1.5" />
                  Open WhatsApp
                </a>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-sand-50 border border-warmgrey-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-400 block">Recipient</span>
                <span className="font-bold text-ocean-900">{whatsAppModalData.guest_name}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-muted-400 block">Phone</span>
                <span className="font-mono font-bold text-ocean-900">+{whatsAppModalData.clean_mobile}</span>
              </div>
            </div>

            {/* Message Preview */}
            <div>
              <label className="block text-[11px] font-semibold text-charcoal-700 mb-1">
                Prefilled WhatsApp Message Preview:
              </label>
              <div className="p-3 rounded-xl bg-sand-100/60 border border-warmgrey-300 font-sans text-xs text-charcoal-800 whitespace-pre-wrap leading-relaxed">
                {whatsAppModalData.prefilled_message}
              </div>
            </div>

            {/* Guidance Alert */}
            <div className="p-3 rounded-lg bg-ocean-50 border border-ocean-200 text-ocean-900 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-ocean-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-[11px]">
                <p className="font-semibold">Workflow Note for Owner:</p>
                <p>
                  Clicking <b>"Open WhatsApp"</b> opens WhatsApp Web or the WhatsApp desktop/mobile app with this pre-composed message ready to send.
                </p>
                {!whatsAppModalData.has_public_link && (
                  <p className="text-amber-800 font-medium">
                    Since the invoice is in local storage mode, use <b>"Download PDF"</b> and attach the downloaded invoice directly into the WhatsApp conversation.
                  </p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
