export const products = [
  {
    id: 1,
    name: 'LED лампа Премиум',
    price: 1250,
    oldPrice: 1500,
    image: 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=500&h=500&fit=crop',
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=500&fit=crop',
      'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=500&h=500&fit=crop',
      'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=500&h=500&fit=crop'
    ],
    badge: 'Новинка',
    description: 'Высококачественная LED лампа, 12W, E27, теплый свет',
    specs: { wattage: '12W', base: 'E27', temperature: '2700K' },
    sku: 'LED-PREM-12W-E27',
    rating: 4.5,
    reviews: 23,
    inStock: true,
    stockCount: 50,
    category: 'LED лампы',
    features: [
      'Energy efficiency class A++',
      'Service life up to 25,000 hours',
      'Instant start without flickering',
      'Environmentally friendly materials'
    ],
    specifications: {
      'Power': '12W',
      'Luminous flux': '1050 lm',
      'Base type': 'E27',
      'Color temperature': '2700K (Warm)',
      'Color rendering index': 'RA > 80',
      'Operating voltage': '220-240V',
      'Diameter': '60mm',
      'Height': '110mm',
      'Warranty period': '2 years'
    }
  },
  {
    id: 2,
    name: 'Галогенная лампа 50W',
    price: 850,
    image: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=500&h=500&fit=crop'
    ],
    description: 'Галогенная лампа, 50W, GU10, нейтральный свет',
    specs: { wattage: '50W', base: 'GU10', temperature: '4000K' },
    sku: 'HAL-50W-GU10',
    rating: 4.2,
    reviews: 15,
    inStock: true,
    stockCount: 30,
    category: 'Галогенные лампы'
  },
  {
    id: 3,
    name: 'Энергосберегающая лампа',
    price: 650,
    oldPrice: 1500,
    image: 'https://images.unsplash.com/photo-1543198126-a8ad8e47fb22?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1543198126-a8ad8e47fb22?w=500&h=500&fit=crop'
    ],
    badge: 'Акция',
    description: 'Компактная люминесцентная лампа, 15W, E14',
    specs: { wattage: '15W', base: 'E14', temperature: '2700K' },
    sku: 'CFL-15W-E14',
    rating: 4.0,
    reviews: 8,
    inStock: true,
    stockCount: 20,
    category: 'Энергосберегающие'
  },
  {
    id: 4,
    name: 'Умная LED лампа',
    price: 2450,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&h=500&fit=crop'
    ],
    description: 'WiFi управляемая LED лампа, RGB, E27',
    specs: { wattage: '9W', base: 'E27', temperature: 'RGB' },
    sku: 'LED-SMART-9W-E27',
    rating: 4.7,
    reviews: 42,
    inStock: true,
    stockCount: 15,
    category: 'Умные лампы'
  },
  {
    id: 5,
    name: 'LED лампа Стандарт',
    price: 450,
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=500&fit=crop'
    ],
    description: 'Стандартная LED лампа, 8W, E27, холодный свет',
    specs: { wattage: '8W', base: 'E27', temperature: '6500K' },
    sku: 'LED-STD-8W-E27',
    rating: 4.3,
    reviews: 18,
    inStock: true,
    stockCount: 100,
    category: 'LED лампы'
  },
  {
    id: 6,
    name: 'Галогенная лампа 35W',
    price: 650,
    image: 'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=500&h=500&fit=crop'
    ],
    description: 'Галогенная лампа, 35W, MR16, теплый свет',
    specs: { wattage: '35W', base: 'MR16', temperature: '2700K' },
    sku: 'HAL-35W-MR16',
    rating: 4.1,
    reviews: 12,
    inStock: true,
    stockCount: 25,
    category: 'Галогенные лампы'
  },
  {
    id: 7,
    name: 'LED лампа накаливания',
    price: 950,
    image: 'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=500&h=500&fit=crop'
    ],
    badge: 'Популярно',
    description: 'Винтажная LED лампа накаливания, 6W, E27',
    specs: { wattage: '6W', base: 'E27', temperature: '2200K' },
    sku: 'LED-FIL-6W-E27',
    rating: 4.6,
    reviews: 31,
    inStock: true,
    stockCount: 40,
    category: 'LED лампы'
  },
  {
    id: 8,
    name: 'LED линейная лампа',
    price: 750,
    image: 'https://images.unsplash.com/photo-1513506003011-3b03c80175e8?w=500&h=500&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1513506003011-3b03c80175e8?w=500&h=500&fit=crop'
    ],
    description: 'LED линейная лампа, 20W, T8, холодный свет',
    specs: { wattage: '20W', base: 'T8', temperature: '6500K' },
    sku: 'LED-TUBE-20W-T8',
    rating: 4.4,
    reviews: 22,
    inStock: true,
    stockCount: 35,
    category: 'LED лампы'
  }
];

export const categories = [
  { id: 'led', name: 'LED лампы', count: 8 },
  { id: 'halogen', name: 'Галогенные лампы', count: 5 },
  { id: 'energy', name: 'Энергосберегающие', count: 4 },
  { id: 'smart', name: 'Умные лампы', count: 3 }
];

export const cartItems = [
  {
    id: 1,
    productId: 1,
    name: 'LED лампа Премиум',
    price: 1250,
    oldPrice: 1500,
    quantity: 2,
    image: 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=100&h=100&fit=crop',
    specs: '12W, E27, 2700K',
    sku: 'LED-PREM-12W-E27'
  },
  {
    id: 2,
    productId: 7,
    name: 'LED лампа накаливания',
    price: 950,
    quantity: 1,
    image: 'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=100&h=100&fit=crop',
    specs: '6W, E27, 2200K',
    sku: 'LED-FIL-6W-E27'
  },
  {
    id: 3,
    productId: 4,
    name: 'Умная LED лампа',
    price: 2450,
    quantity: 1,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=100&h=100&fit=crop',
    specs: '9W, E27, RGB',
    sku: 'LED-SMART-9W-E27'
  }
];

export const reviews = [
  {
    id: 1,
    author: 'Alexander P.',
    rating: 5.0,
    date: '15 March 2024',
    text: 'Excellent lamp! Bright, economical, and the light is very pleasant. I use it in the living room, completely replaced the old incandescent bulb. Recommend!',
    helpful: 12
  },
  {
    id: 2,
    author: 'Maria S.',
    rating: 4.0,
    date: '28 February 2024',
    text: 'Good quality lamp, bright light. The only thing is it\'s slightly larger than I expected, but it fit in my lamp. Works fine, no flickering.',
    helpful: 8
  }
];

export const ratingDistribution = [
  { stars: 5, count: 14, percentage: 60 },
  { stars: 4, count: 6, percentage: 25 },
  { stars: 3, count: 2, percentage: 10 },
  { stars: 2, count: 1, percentage: 5 },
  { stars: 1, count: 0, percentage: 0 }
];
