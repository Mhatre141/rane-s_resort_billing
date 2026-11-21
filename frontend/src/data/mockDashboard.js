/**
 * Mock Data for Dashboard Page
 * Represents billing metrics and recent activity for the resort owner.
 */

export const MOCK_DASHBOARD_METRICS = {
  todayRevenue: 14280,
  activeBillsCount: 2,
  pendingPaymentsAmount: 1000,
  invoicesGeneratedCount: 42,
};

export const MOCK_RECENT_BILLING_ACTIVITY = [
  {
    id: 'act-1',
    invoiceNumber: 'RR-2026-0042',
    guestName: 'Vikramaditya Patil',
    room: 'Room 103',
    date: 'Today, 11:30 AM',
    amount: 10840,
    paymentStatus: 'Paid',
    paymentMethod: 'UPI',
  },
  {
    id: 'act-2',
    invoiceNumber: 'RR-2026-0041',
    guestName: 'Ananya Deshmukh',
    room: 'Room 102',
    date: 'Yesterday, 10:45 AM',
    amount: 6570,
    paymentStatus: 'Paid',
    paymentMethod: 'Card',
  },
  {
    id: 'act-3',
    invoiceNumber: 'RR-2026-0040',
    guestName: 'Rohan Mehta',
    room: 'Room 105',
    date: '14 Nov 2026',
    amount: 8600,
    paymentStatus: 'Paid',
    paymentMethod: 'Cash',
  },
  {
    id: 'act-4',
    invoiceNumber: 'RR-2026-0039',
    guestName: 'Kunal Sawant',
    room: 'Room 101',
    date: '12 Nov 2026',
    amount: 7880,
    paymentStatus: 'Paid',
    paymentMethod: 'UPI',
  },
  {
    id: 'act-5',
    invoiceNumber: 'RR-2026-0037',
    guestName: 'Amitabh Sen',
    room: 'Room 104',
    date: '07 Nov 2026',
    amount: 8000,
    paymentStatus: 'Partial',
    paymentMethod: 'Balance Due',
  },
];

