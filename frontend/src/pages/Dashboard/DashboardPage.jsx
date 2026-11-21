import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  Receipt,
  Clock,
  FileCheck2,
  PlusCircle,
  History,
  UtensilsCrossed,
  ArrowRight,
  ExternalLink,
  BedDouble,
  FileText,
  Loader2,
} from 'lucide-react';
import SummaryCard from '../../components/common/SummaryCard';
import Card, { CardHeader } from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import roomStayService from '../../services/roomStayService';
import billingService from '../../services/billingService';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    todayRevenue: 0,
    activeBillsCount: 0,
    pendingPaymentsAmount: 0,
    invoicesGeneratedCount: 0,
  });
  const [recentInvoices, setRecentInvoices] = useState([]);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      setLoading(true);
      try {
        const [roomsRes, invoicesRes] = await Promise.all([
          roomStayService.getRooms(),
          billingService.getInvoices(),
        ]);

        if (!isMounted) return;

        let activeCount = 0;
        if (roomsRes.success && Array.isArray(roomsRes.data)) {
          activeCount = roomsRes.data.filter((r) => r.has_active_stay).length;
        }

        let invoices = [];
        let totalRev = 0;
        let pending = 0;
        let generatedCount = 0;

        if (invoicesRes.success && Array.isArray(invoicesRes.data)) {
          invoices = invoicesRes.data;
          const completed = invoices.filter((inv) => inv.status === 'completed');
          generatedCount = completed.length;

          // Uncollected balance across active running bills
          const activeStays = invoices.filter((inv) => inv.status === 'active');
          pending = activeStays.reduce((sum, inv) => sum + (Number(inv.balance_due) || 0), 0);

          // Total revenue recorded from payments
          totalRev = invoices.reduce((sum, inv) => sum + (Number(inv.amount_paid) || 0), 0);
        }

        setMetrics({
          todayRevenue: totalRev,
          activeBillsCount: activeCount,
          pendingPaymentsAmount: pending,
          invoicesGeneratedCount: generatedCount,
        });
        setRecentInvoices(invoices.slice(0, 6));
      } catch (err) {
        console.error('Failed to load dashboard metrics', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Columns for Recent Billing Activity Table
  const activityColumns = [
    {
      header: 'Invoice No.',
      key: 'invoice_number',
      render: (row) => (
        <span className="font-mono font-semibold text-ocean-900 text-xs sm:text-sm">
          {row.invoice_number || `Stay #${row.id}`}
        </span>
      ),
    },
    {
      header: 'Guest Name',
      key: 'guest_name',
      render: (row) => (
        <div>
          <span className="font-medium text-charcoal-900 block">{row.guest_name}</span>
          <span className="text-[11px] text-muted-400">Mobile: {row.guest_mobile || 'N/A'}</span>
        </div>
      ),
    },
    {
      header: 'Room',
      key: 'room_number',
      render: (row) => (
        <span className="inline-flex items-center text-xs text-charcoal-700 bg-sand-100 px-2.5 py-1 rounded-md font-medium border border-warmgrey-300">
          <BedDouble className="w-3 h-3 mr-1 text-driftwood-500" />
          Room {row.room_number}
        </span>
      ),
    },
    {
      header: 'Stay Date',
      key: 'check_in_at',
      cellClassName: 'text-muted-500 text-xs',
      render: (row) => {
        const d = row.check_in_at ? new Date(row.check_in_at) : new Date();
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      },
    },
    {
      header: 'Amount',
      key: 'total_amount',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-charcoal-900">
          ₹{Number(row.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      align: 'center',
      render: (row) => <StatusBadge status={row.status === 'completed' ? 'Paid' : 'Active'} />,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Resort Header Greeting Banner */}
      <div className="bg-gradient-to-r from-ocean-700 via-ocean-600 to-ocean-800 rounded-2xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white/10 text-seafoam-200 border border-white/10 mb-2">
            Resort Billing Overview
          </span>
          <h2 className="text-2xl sm:text-3xl font-resort font-bold tracking-tight text-white mb-2">
            Good day, Resort Manager
          </h2>
          <p className="text-sand-100 text-xs sm:text-sm leading-relaxed">
            Monitor real-time room billing activity, manage running orders, and track guest settlements for Rane's Resort cottages.
          </p>
        </div>
      </div>

      {/* 4 Focused Billing Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <SummaryCard
          title="Revenue Collected"
          value={loading ? '...' : `₹${metrics.todayRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          subtitle="Direct bill & order settlements"
          icon={IndianRupee}
          variant="ocean"
        />

        <SummaryCard
          title="Active Bills"
          value={loading ? '...' : metrics.activeBillsCount}
          subtitle="Cottages with open running bills"
          icon={Receipt}
          variant="seafoam"
        />

        <SummaryCard
          title="Pending Payments"
          value={loading ? '...' : `₹${metrics.pendingPaymentsAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          subtitle="Uncollected balances across stays"
          icon={Clock}
          variant="amber"
        />

        <SummaryCard
          title="Invoices Generated"
          value={loading ? '...' : metrics.invoicesGeneratedCount}
          subtitle="Total finalized invoice records"
          icon={FileCheck2}
          variant="sand"
        />
      </div>

      {/* Quick Actions Bar */}
      <Card padding="sm" className="bg-sand-50/70 border-warmgrey-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-700">
              Quick Actions:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <Button
              variant="primary"
              size="sm"
              icon={PlusCircle}
              onClick={() => navigate('/billing/new')}
            >
              Create New Bill
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={History}
              onClick={() => navigate('/history')}
            >
              View Billing History
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={UtensilsCrossed}
              onClick={() => navigate('/menu')}
            >
              Manage Food Menu
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Grid: Recent Activity & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* A. Recent Billing Activity Table (2 Cols on lg) */}
        <div className="lg:col-span-2 space-y-4">
          <Card padding="none">
            <div className="p-5 border-b border-warmgrey-200 flex items-center justify-between">
              <div>
                <h3 className="font-resort font-bold text-lg text-ocean-900">
                  Recent Billing Activity
                </h3>
                <p className="text-xs text-muted-500 mt-0.5">
                  Latest room settlements, advance records, and bill events
                </p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                icon={ArrowRight}
                iconPosition="right"
                onClick={() => navigate('/history')}
              >
                View All
              </Button>
            </div>

            {loading ? (
              <div className="p-10 flex flex-col items-center justify-center text-muted-400">
                <Loader2 className="w-6 h-6 animate-spin text-ocean-600 mb-2" />
                <span className="text-xs">Loading billing activity...</span>
              </div>
            ) : recentInvoices.length === 0 ? (
              <div className="p-10 text-center text-muted-400">
                <Receipt className="w-8 h-8 mx-auto mb-2 text-driftwood-300" />
                <p className="text-sm font-medium text-charcoal-700">No billing activity recorded yet</p>
                <p className="text-xs text-muted-400 mt-1">Check in a guest or create a room bill to begin.</p>
              </div>
            ) : (
              <DataTable
                columns={activityColumns}
                data={recentInvoices}
                keyField="id"
                className="border-0 shadow-none rounded-none rounded-b-xl"
              />
            )}
          </Card>
        </div>

        {/* C. Recent Invoices List (1 Col on lg) */}
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Recent Invoices"
              subtitle="Latest finalized invoice records"
              action={
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => navigate('/history')}
                >
                  History
                </Button>
              }
            />

            {loading ? (
              <div className="p-8 flex flex-col items-center justify-center text-muted-400">
                <Loader2 className="w-5 h-5 animate-spin text-ocean-600 mb-2" />
                <span className="text-xs">Loading invoices...</span>
              </div>
            ) : recentInvoices.length === 0 ? (
              <div className="p-6 text-center text-muted-400">
                <FileText className="w-6 h-6 mx-auto mb-2 text-driftwood-300" />
                <p className="text-xs">No invoices generated yet</p>
              </div>
            ) : (
              <div className="divide-y divide-warmgrey-100">
                {recentInvoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between group hover:bg-sand-50/50 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                    onClick={() => navigate('/history')}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="p-2 rounded-lg bg-sand-100 text-ocean-700 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-charcoal-900 group-hover:text-ocean-700 transition-colors">
                          {invoice.guest_name}
                        </p>
                        <div className="flex items-center space-x-2 text-xs text-muted-400 mt-0.5">
                          <span className="font-mono text-ocean-800">
                            {invoice.invoice_number || `Stay #${invoice.id}`}
                          </span>
                          <span>•</span>
                          <span>Room {invoice.room_number}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-charcoal-900 block">
                        ₹{Number(invoice.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[11px] text-subtlegreen-700 font-medium">
                        {invoice.status === 'completed' ? 'Paid' : 'Active'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-warmgrey-200">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                icon={ExternalLink}
                onClick={() => navigate('/history')}
              >
                Browse Full Invoice Archive
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
