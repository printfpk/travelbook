export const STEPS = [
  'intro',
  'name',
  'phone',
  'photos',
  'album',
  'address',
  'payment',
  'done',
];

export const ALBUMS = [
  {
    name: 'Classic',
    dimensions: '8 × 8 in',
    pages: '20 pages',
    details: '8 × 8 in · 20 pages',
    price: 999,
    theme: 'sand',
  },
  {
    name: 'Signature',
    dimensions: '10 × 10 in',
    pages: '30 pages',
    details: '10 × 10 in · 30 pages',
    price: 1499,
    theme: 'dark',
  },
  {
    name: 'Heirloom',
    dimensions: '12 × 12 in',
    pages: '40 pages',
    details: '12 × 12 in · 40 pages',
    price: 2299,
    theme: 'sage',
  },
];

export const MEMORY_PHOTOS = [
  {
    src: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80',
    alt: 'Warm wedding moment',
  },
  {
    src: 'https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=400&q=80',
    alt: 'Friends laughing together outdoors',
  },
  {
    src: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=400&q=80',
    alt: 'Golden hour landscape memory',
  },
];

export const formatMoney = (amount) =>
  `₹${Number(amount).toLocaleString('en-IN')}`;

