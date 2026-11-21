/**
 * Mock Settings Configuration
 * Default resort metadata, room configs, billing rules, and admin profile.
 */

export const MOCK_RESORT_SETTINGS = {
  resortDetails: {
    resortName: "Rane's Resort",
    tagline: 'Beachside Cottages & Coastal Retreat',
    contactNumber: '+91 98221 54321',
    email: 'billing@ranesresort.com',
    address: 'Near Sunset Beach, Coastal Highway, Malvan - 416606',
    gstin: '27AABCU9603R1ZM',
    logoPath: '/assets/ranes-resort-logo.png',
  },
  billingSettings: {
    invoicePrefix: 'RR-',
    invoiceYearSuffix: true,
    currencyCode: 'INR',
    currencySymbol: '₹',
    taxEnabled: false,
    taxName: 'GST',
    taxRatePercent: 0,
    taxNotes: 'Tax obligations will be configured once verified by the resort accountant.',
    enableDiscounts: true,
    allowAdvancePayments: true,
  },
  adminProfile: {
    name: 'Resort Administrator',
    email: 'admin@ranesresort.com',
    role: 'Primary Owner / Admin',
    lastLogin: '19 Nov 2026, 09:15 AM',
  },
};

export const INITIAL_ROOM_CONFIGS = [
  { id: 'room-101', number: '101', name: 'Cottage 101 (Sea Breeze)', type: 'Deluxe Beachside Cottage', defaultPackagePrice: 3500, active: true },
  { id: 'room-102', number: '102', name: 'Cottage 102 (Palm Haven)', type: 'Standard Cottage', defaultPackagePrice: 2800, active: true },
  { id: 'room-103', number: '103', name: 'Cottage 103 (Coral Suite)', type: 'Family Suite Cottage', defaultPackagePrice: 4500, active: true },
  { id: 'room-104', number: '104', name: 'Cottage 104 (Ocean Crest)', type: 'Deluxe Beachside Cottage', defaultPackagePrice: 3500, active: true },
  { id: 'room-105', number: '105', name: 'Cottage 105 (Sunset View)', type: 'Deluxe Beachside Cottage', defaultPackagePrice: 3500, active: true },
  { id: 'room-106', number: '106', name: 'Cottage 106 (Whispering Palms)', type: 'Standard Cottage', defaultPackagePrice: 2800, active: true },
];

