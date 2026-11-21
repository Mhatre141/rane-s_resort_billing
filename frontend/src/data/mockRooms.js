/**
 * Mock Rooms and Active Stays Data
 * Represents cottage rooms and active billing sessions for visual demonstration.
 */

export const MOCK_ROOMS = [
  {
    id: 'room-101',
    number: '101',
    name: 'Cottage 101 (Sea Breeze)',
    category: 'Deluxe Beachside Cottage',
    defaultPackagePrice: 3500,
    status: 'Occupied',
    activeStay: {
      stayId: 'stay-101',
      guestName: 'Sunil Kulkarni',
      mobile: '+91 98220 14589',
      guestCount: 2,
      checkInDate: '2026-11-18 12:30 PM',
      packageAmount: 3500,
      advancePayment: 2000,
      notes: 'Late checkout requested around 1 PM. Prefers less spicy food.',
      orders: [
        { id: 'ord-1', itemName: 'Chicken Thali', category: 'Main Course', quantity: 2, unitPrice: 250, total: 500, orderedAt: '2026-11-18 08:30 PM' },
        { id: 'ord-2', itemName: 'Fresh Lime Soda', category: 'Beverages', quantity: 2, unitPrice: 60, total: 120, orderedAt: '2026-11-18 09:00 PM' },
        { id: 'ord-3', itemName: 'Tea', category: 'Beverages', quantity: 2, unitPrice: 25, total: 50, orderedAt: '2026-11-19 07:30 AM' },
        { id: 'ord-4', itemName: 'Poha', category: 'Breakfast', quantity: 2, unitPrice: 60, total: 120, orderedAt: '2026-11-19 08:15 AM' },
      ],
      additionalCharges: 100, // Extra laundry / beach towel
      additionalChargesReason: 'Beach towel service',
      discountAmount: 0,
    },
  },
  {
    id: 'room-102',
    number: '102',
    name: 'Cottage 102 (Palm Haven)',
    category: 'Standard Cottage',
    defaultPackagePrice: 2800,
    status: 'Vacant',
    activeStay: null,
  },
  {
    id: 'room-103',
    number: '103',
    name: 'Cottage 103 (Coral Suite)',
    category: 'Family Suite Cottage',
    defaultPackagePrice: 4500,
    status: 'Vacant',
    activeStay: null,
  },
  {
    id: 'room-104',
    number: '104',
    name: 'Cottage 104 (Ocean Crest)',
    category: 'Deluxe Beachside Cottage',
    defaultPackagePrice: 3500,
    status: 'Occupied',
    activeStay: {
      stayId: 'stay-104',
      guestName: 'Dr. Rajesh Sharma',
      mobile: '+91 94231 87654',
      guestCount: 3,
      checkInDate: '2026-11-17 02:00 PM',
      packageAmount: 4200,
      advancePayment: 3000,
      notes: 'Extra bedding provided for 1 child.',
      orders: [
        { id: 'ord-11', itemName: 'Veg Thali', category: 'Main Course', quantity: 2, unitPrice: 180, total: 360, orderedAt: '2026-11-17 08:45 PM' },
        { id: 'ord-12', itemName: 'Jeera Rice', category: 'Main Course', quantity: 1, unitPrice: 110, total: 110, orderedAt: '2026-11-17 08:45 PM' },
        { id: 'ord-13', itemName: 'Dal Fry', category: 'Main Course', quantity: 1, unitPrice: 130, total: 130, orderedAt: '2026-11-17 08:45 PM' },
        { id: 'ord-14', itemName: 'Mineral Water', category: 'Beverages', quantity: 3, unitPrice: 30, total: 90, orderedAt: '2026-11-18 10:00 AM' },
        { id: 'ord-15', itemName: 'Paneer Pakoda', category: 'Snacks', quantity: 2, unitPrice: 140, total: 280, orderedAt: '2026-11-18 05:30 PM' },
      ],
      additionalCharges: 250, // Extra mattress fee
      additionalChargesReason: 'Extra mattress setup',
      discountAmount: 100,
    },
  },
  {
    id: 'room-105',
    number: '105',
    name: 'Cottage 105 (Sunset View)',
    category: 'Deluxe Beachside Cottage',
    defaultPackagePrice: 3500,
    status: 'Vacant',
    activeStay: null,
  },
  {
    id: 'room-106',
    number: '106',
    name: 'Cottage 106 (Whispering Palms)',
    category: 'Standard Cottage',
    defaultPackagePrice: 2800,
    status: 'Vacant',
    activeStay: null,
  },
];

