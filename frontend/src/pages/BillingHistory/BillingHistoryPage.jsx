import React, { useState, useEffect, useCallback } from 'react';
import {
  History,
  Search,
  Filter,
  FileText,
  Download,
  Eye,
  BedDouble,
  X,
  Printer,
  Calendar,
  IndianRupee,
  ShieldCheck,
  Share2,
  RefreshCw,
  ExternalLink,
  MessageCircle,
  Cloud,
  HardDrive,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import SearchInput from '../../components/common/SearchInput';
import SelectField from '../../components/common/SelectField';
import InputField from '../../components/common/InputField';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import billingService from '../../services/billingService';
import roomStayService from '../../services/roomStayService';

export default function BillingHistoryPage() {
  const [invoices, setInvoices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageStatus, setStorageStatus] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modals
  const [activeInvoiceModal, setActiveInvoiceModal] = useState(null);
  const [whatsAppModalData, setWhatsAppModalData] = useState(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Load invoices and rooms
  const loadInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (selectedRoom) params.room_number = selectedRoom;
      if (selectedStatus) params.status = selectedStatus;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const [invRes, roomRes, storageRes] = await Promise.all([
        billingService.getInvoices(params),
        roomStayService.getRooms(false),
        billingService.getStorageStatus(),
      ]);

      if (invRes.success && invRes.data) {
        setInvoices(invRes.data);
      }
      if (roomRes.success && roomRes.data) {
        setRooms(roomRes.data);
      }
      if (storageRes.success && storageRes.data) {
        setStorageStatus(storageRes.data);
      }
    } catch (err) {
      console.error('Error loading invoices:', err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedRoom, selectedStatus, dateFrom, dateTo]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  // Handle Download PDF
  const handleDownloadPdf = (stayId, invoiceNumber) => {
    if (!stayId) return;
    const filename = invoiceNumber ? `${invoiceNumber}.pdf` : `Invoice-Stay-${stayId}.pdf`;
    billingService.downloadInvoicePdf(stayId, filename);
  };

  // Open WhatsApp Share Modal
  const handleOpenWhatsAppModal = async (stay) => {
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

  // Table Columns
  const columns = [
    {
      header: 'Invoice No.',
      key: 'invoice_number',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-ocean-900 text-xs sm:text-sm block">
            {row.invoice_number || `INV-${row.id}`}
          </span>
          <span className="text-[10px] text-muted-400">
            Stay #{row.id}
          </span>
        </div>
      ),
    },
    {
      header: 'Guest Name',
      key: 'guest_name',
      render: (row) => (
        <div>
          <span className="font-semibold text-charcoal-900 block">{row.guest_name || 'Guest'}</span>
          <span className="text-[11px] text-muted-500 font-mono">{row.guest_mobile}</span>
        </div>
      ),
    },
    {
      header: 'Room',
      key: 'room_number',
      render: (row) => (
        <span className="inline-flex items-center text-xs text-charcoal-700 bg-sand-100 px-2.5 py-0.5 rounded-md font-medium border border-warmgrey-200">
          <BedDouble className="w-3 h-3 mr-1 text-driftwood-500" />
          Room {row.room_number}
        </span>
      ),
    },
    {
      header: 'Stay Dates',
      key: 'check_in_at',
      render: (row) => (
        <div className="text-xs text-muted-600">
          <span>{new Date(row.check_in_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
          <span className="mx-1">→</span>
          <span>
            {row.check_out_at
              ? new Date(row.check_out_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              : 'Ongoing'}
          </span>
        </div>
      ),
    },
    {
      header: 'Total (₹)',
      key: 'total_amount',
      align: 'right',
      render: (row) => (
        <span className="font-bold font-mono text-charcoal-900">
          ₹{Number(row.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Paid (₹)',
      key: 'amount_paid',
      align: 'right',
      render: (row) => (
        <span className="font-semibold font-mono text-subtlegreen-700">
          ₹{Number(row.amount_paid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Balance (₹)',
      key: 'balance_due',
      align: 'right',
      render: (row) => (
        <span
          className={`font-mono font-bold ${
            Number(row.balance_due) > 0 ? 'text-amber-700' : 'text-muted-400'
          }`}
        >
          ₹{Number(row.balance_due).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      align: 'center',
      render: (row) => (
        <StatusBadge
          status={row.status === 'completed' ? 'Paid' : row.status === 'active' ? 'Active' : row.status}
        />
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          {/* View Statement */}
          <button
            type="button"
            onClick={() => setActiveInvoiceModal(row)}
            className="p-1.5 rounded-lg text-ocean-700 bg-ocean-50 hover:bg-ocean-100 border border-ocean-100 transition-colors"
            title="View Bill Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          {/* Download Official PDF */}
          <button
            type="button"
            onClick={() => handleDownloadPdf(row.id, row.invoice_number)}
            className="p-1.5 rounded-lg text-driftwood-700 bg-sand-100 hover:bg-sand-200 border border-sand-300 transition-colors"
            title="Download PDF Invoice"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* WhatsApp Share */}
          <button
            type="button"
            onClick={() => handleOpenWhatsAppModal(row)}
            className="p-1.5 rounded-lg text-subtlegreen-700 bg-subtlegreen-50 hover:bg-subtlegreen-100 border border-subtlegreen-200 transition-colors"
            title="Share on WhatsApp"
          >
            <MessageCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const roomOptions = [
    { value: '', label: 'All Cottage Rooms' },
    ...rooms.map((r) => ({
      value: r.room_number,
      label: `Room ${r.room_number}`,
    })),
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header & Storage Status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-warmgrey-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-muted-400 mb-1">
            <span>Archive</span>
            <span>/</span>
            <span className="text-ocean-800 font-medium">Historical Invoices</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-resort font-bold text-ocean-900">
            Billing & Invoice History
          </h2>
          <p className="text-xs sm:text-sm text-muted-500 mt-0.5">
            Search archived guest stays, download ReportLab PDF invoices, and share bills via WhatsApp.
          </p>
        </div>

        {/* Storage Health Pill */}
        <div className="flex items-center space-x-2">
          {storageStatus?.configured ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-subtlegreen-50 text-subtlegreen-800 border border-subtlegreen-200">
              <Cloud className="w-3.5 h-3.5 mr-1.5 text-subtlegreen-600" />
              Cloudflare R2 / S3 Connected
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-sand-100 text-charcoal-700 border border-warmgrey-300">
              <HardDrive className="w-3.5 h-3.5 mr-1.5 text-driftwood-600" />
              Local Storage Mode (S3 Optional)
            </span>
          )}

          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={loadInvoices}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card padding="sm" className="bg-sand-50/60 border-warmgrey-200">
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5">
              <SearchInput
                placeholder="Search by invoice number, guest name, or mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
              />
            </div>

            <div className="lg:col-span-3">
              <SelectField
                value={selectedRoom}
                onChange={(e) => setSelectedRoom(e.target.value)}
                options={roomOptions}
              />
            </div>

            <div className="lg:col-span-2">
              <SelectField
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'completed', label: 'Completed (Paid)' },
                  { value: 'active', label: 'Active (Running)' },
                ]}
              />
            </div>

            <div className="lg:col-span-2 flex items-center justify-end">
              {(searchQuery || selectedRoom || selectedStatus || dateFrom || dateTo) && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={X}
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedRoom('');
                    setSelectedStatus('');
                    setDateFrom('');
                    setDateTo('');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {/* Date Range Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-warmgrey-200 text-xs">
            <div className="flex items-center space-x-2">
              <span className="text-muted-500 whitespace-nowrap">From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-warmgrey-300 text-xs font-mono"
              />
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-muted-500 whitespace-nowrap">To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-warmgrey-300 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Invoices Table */}
      <DataTable
        columns={columns}
        data={invoices}
        keyField="id"
        emptyTitle="No billing records found"
        emptyMessage="No historical stays or invoices match the selected filter criteria."
      />

      {/* Invoice Statement Modal */}
      {activeInvoiceModal && (
        <Modal
          isOpen={Boolean(activeInvoiceModal)}
          onClose={() => setActiveInvoiceModal(null)}
          title={`Invoice ${activeInvoiceModal.invoice_number || `INV-${activeInvoiceModal.id}`}`}
          subtitle={`Guest stay summary for ${activeInvoiceModal.guest_name}`}
          maxWidth="max-w-2xl"
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                onClick={() => window.print()}
              >
                Print Slip
              </Button>
              <div className="flex items-center space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={MessageCircle}
                  onClick={() => handleOpenWhatsAppModal(activeInvoiceModal)}
                >
                  WhatsApp Share
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={() => handleDownloadPdf(activeInvoiceModal.id, activeInvoiceModal.invoice_number)}
                >
                  Download Official PDF
                </Button>
              </div>
            </div>
          }
        >
          <div className="p-4 bg-sand-50/50 rounded-xl border border-warmgrey-200 text-xs space-y-4">
            {/* Top Info */}
            <div className="flex items-center justify-between border-b border-warmgrey-200 pb-3">
              <div>
                <h4 className="font-resort font-bold text-base text-ocean-900">
                  Rane's Resort
                </h4>
                <p className="text-[11px] text-muted-500">Beachside Cottages & Retreat</p>
                <p className="text-[10px] text-muted-400 mt-0.5">Devbagh Beach Road, Malvan</p>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-sm text-ocean-900 block">
                  {activeInvoiceModal.invoice_number || `INV-${activeInvoiceModal.id}`}
                </span>
                <span className="text-[11px] text-muted-500 block">
                  Check-in: {new Date(activeInvoiceModal.check_in_at).toLocaleDateString('en-IN')}
                </span>
                <StatusBadge status={activeInvoiceModal.status} className="mt-1" />
              </div>
            </div>

            {/* Guest & Room Details */}
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-warmgrey-200 text-charcoal-800">
              <div>
                <p className="text-[10px] uppercase font-semibold text-muted-400">Billed To</p>
                <p className="font-bold text-sm text-ocean-900">{activeInvoiceModal.guest_name}</p>
                <p className="text-muted-500">{activeInvoiceModal.guest_mobile}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-semibold text-muted-400">Accommodation</p>
                <p className="font-bold text-sm text-ocean-900">Cottage {activeInvoiceModal.room_number}</p>
                <p className="text-muted-500">{activeInvoiceModal.number_of_guests} Guest(s)</p>
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="pt-2 space-y-1.5">
              <div className="flex justify-between text-muted-600">
                <span>Room Package:</span>
                <span className="font-mono font-semibold">
                  ₹{Number(activeInvoiceModal.package_amount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-muted-600">
                <span>Food & Room Service:</span>
                <span className="font-mono font-semibold">
                  +₹{Number(activeInvoiceModal.food_total).toFixed(2)}
                </span>
              </div>
              {Number(activeInvoiceModal.discount_amount) > 0 && (
                <div className="flex justify-between text-subtlegreen-700">
                  <span>Discount:</span>
                  <span className="font-mono font-semibold">
                    -₹{Number(activeInvoiceModal.discount_amount).toFixed(2)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-warmgrey-200 flex justify-between font-bold text-charcoal-900">
                <span>Total Bill Amount:</span>
                <span className="font-mono">
                  ₹{Number(activeInvoiceModal.total_amount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-muted-600">
                <span>Total Paid (Net):</span>
                <span className="font-mono text-ocean-900 font-semibold">
                  -₹{Number(activeInvoiceModal.amount_paid).toFixed(2)}
                </span>
              </div>
              <div className="pt-2 border-t border-warmgrey-200 flex justify-between font-bold text-sm text-ocean-900">
                <span>Remaining Balance Due:</span>
                <span className="font-mono font-bold">
                  ₹{Number(activeInvoiceModal.balance_due).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </Modal>
      )}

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
