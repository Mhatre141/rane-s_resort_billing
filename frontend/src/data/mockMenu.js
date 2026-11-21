/**
 * Sample Menu Mock Data
 * Realistic resort food catalog used for UI demonstration.
 * In later prompts, this will be fetched from FastAPI backend endpoints.
 */

export const MENU_CATEGORIES = [
  'All',
  'Breakfast',
  'Main Course',
  'Snacks',
  'Beverages',
];

export const INITIAL_MOCK_MENU = [
  // Breakfast
  { id: 'item-b1', name: 'Poha', category: 'Breakfast', price: 60, status: 'Active', description: 'Fresh flattened rice tempered with mustard, curry leaves, and peanuts' },
  { id: 'item-b2', name: 'Upma', category: 'Breakfast', price: 70, status: 'Active', description: 'Savory semolina porridge cooked with seasonal vegetables and cashews' },
  { id: 'item-b3', name: 'Masala Omelette', category: 'Breakfast', price: 100, status: 'Active', description: 'Two farm eggs whisked with onions, green chillies, and coastal herbs' },
  { id: 'item-b4', name: 'Bread Butter', category: 'Breakfast', price: 60, status: 'Active', description: 'Toasted bakery bread served with creamy salted butter and jam' },

  // Main Course
  { id: 'item-m1', name: 'Veg Thali', category: 'Main Course', price: 180, status: 'Active', description: 'Traditional coastal thali with 2 sabzis, dal, rice, chapatis, and pickle' },
  { id: 'item-m2', name: 'Chicken Thali', category: 'Main Course', price: 250, status: 'Active', description: 'Coastal homestyle chicken curry, rassa, rice, bhakri/chapati, and solkadhi' },
  { id: 'item-m3', name: 'Paneer Masala', category: 'Main Course', price: 190, status: 'Active', description: 'Soft paneer cubes simmered in spiced onion-tomato gravy' },
  { id: 'item-m4', name: 'Dal Fry', category: 'Main Course', price: 130, status: 'Active', description: 'Yellow lentils tempered with cumin, garlic, and fresh ghee' },
  { id: 'item-m5', name: 'Jeera Rice', category: 'Main Course', price: 110, status: 'Active', description: 'Fragrant basmati rice gently tossed with roasted cumin seeds' },

  // Snacks
  { id: 'item-s1', name: 'French Fries', category: 'Snacks', price: 120, status: 'Active', description: 'Crispy salted potato batons served with dipping sauce' },
  { id: 'item-s2', name: 'Veg Sandwich', category: 'Snacks', price: 100, status: 'Active', description: 'Cucumber, tomato, and mint chutney layered between toasted bread' },
  { id: 'item-s3', name: 'Chicken Sandwich', category: 'Snacks', price: 150, status: 'Active', description: 'Shredded roasted chicken with creamy dressing in grilled bread' },
  { id: 'item-s4', name: 'Paneer Pakoda', category: 'Snacks', price: 140, status: 'Active', description: 'Spiced cottage cheese slices dipped in chickpea batter and crisp-fried' },

  // Beverages
  { id: 'item-bev1', name: 'Tea', category: 'Beverages', price: 25, status: 'Active', description: 'Authentic brewed ginger-cardamom tea' },
  { id: 'item-bev2', name: 'Coffee', category: 'Beverages', price: 40, status: 'Active', description: 'Hot filtered South Indian style milk coffee' },
  { id: 'item-bev3', name: 'Cold Drink', category: 'Beverages', price: 50, status: 'Active', description: 'Chilled carbonated soft beverage (300ml)' },
  { id: 'item-bev4', name: 'Fresh Lime Soda', category: 'Beverages', price: 60, status: 'Active', description: 'Freshly squeezed lime juice with club soda (Sweet / Salt)' },
  { id: 'item-bev5', name: 'Mineral Water', category: 'Beverages', price: 30, status: 'Active', description: 'Packaged drinking water bottle (1 Litre)' },
];

