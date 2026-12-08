import { ALL_PRODUCTS, Product } from '@/lib/products-data';
import { CartItem } from '@/context/CartContext';

export type AdminOrderStatus =
  | 'Pending'
  | 'Printing & Framing'
  | 'Quality Check'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface AdminOrderItem {
  id: string;
  title: string;
  category?: string;
  variant: string;
  price: number;
  quantity: number;
  image: string;
}

export interface AdminOrder {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  createdAt: string;
  status: AdminOrderStatus;
  items: AdminOrderItem[];
  subtotal: number;
  coinsRedeemed: number;
  totalPaid: number;
  paymentMethod: 'UPI / Cards' | 'COD' | 'Lumina Coins';
  notes?: string;
}

export interface AdminProductRecord extends Product {
  inStock: boolean;
  stockQty: number;
  featured?: boolean;
}

export interface AdminCustomer {
  id: string;
  name: string;
  contact: string;
  city: string;
  ordersCount: number;
  totalSpent: number;
  coinsBalance: number;
  tier: 'VIP Gold' | 'Collector' | 'Atelier Member';
  joinedAt: string;
}

export interface AdminStoreSettings {
  storeName: string;
  announcementText: string;
  expressDispatchHours: number;
  freeShippingAbove: number;
  cashbackPercent: number;
  adminPinEnabled: boolean;
  adminPin: string;
}

export const ADMIN_STORAGE_KEYS = {
  orders: 'lumina_admin_orders_v1',
  products: 'lumina_admin_products_v1',
  customers: 'lumina_admin_customers_v1',
  settings: 'lumina_admin_settings_v1',
};

export const INITIAL_ADMIN_SETTINGS: AdminStoreSettings = {
  storeName: 'LUMINA 3D ATELIER',
  announcementText: 'Complimentary Handcrafted Gift Packaging & Fast Pan-India Air Delivery',
  expressDispatchHours: 24,
  freeShippingAbove: 999,
  cashbackPercent: 10,
  adminPinEnabled: false,
  adminPin: '1234',
};

export const INITIAL_ADMIN_ORDERS: AdminOrder[] = [
  {
    orderId: 'LUM-2026-8412',
    customerName: 'Shree Bhagwan',
    customerPhone: '+91 98290 44120',
    customerCity: 'Jaipur, RJ',
    createdAt: '08 Dec 2026, 06:40 PM',
    status: 'Printing & Framing',
    items: [
      {
        id: 'omgs-ap-01-classic-gold',
        title: 'Frameless Crystal Clear Acrylic Wall Art',
        category: 'Acrylic Photos',
        variant: 'Studio Classic (12" × 16") • 24K Royal Gold • Custom Photo Fitted • Shree Bhagwan | 🎂 DOB: 19 Aug 2003',
        price: 1799,
        quantity: 1,
        image: '/assets/products/royal-gold-frame.jpg',
      },
    ],
    subtotal: 1799,
    coinsRedeemed: 200,
    totalPaid: 1599,
    paymentMethod: 'UPI / Cards',
    notes: 'Full bleed photo inside 24K Gold frame with Name + DOB plate',
  },
  {
    orderId: 'LUM-2026-8409',
    customerName: 'Ananya Sharma',
    customerPhone: '+91 98112 73019',
    customerCity: 'Mumbai, MH',
    createdAt: '08 Dec 2026, 02:15 PM',
    status: 'Quality Check',
    items: [
      {
        id: 'omgs-wc-03',
        title: 'Circle Acrylic Photo Wall Clock',
        category: 'Acrylic Wall Clocks',
        variant: 'Standard Atelier Edition • Custom Photo Uploaded',
        price: 999,
        quantity: 1,
        image: '/assets/clocks/clock-03-circle-acrylic-photo-wall-clock.jpg',
      },
      {
        id: 'omgs-wc-04',
        title: 'Heart Shape Acrylic Wall Clock',
        category: 'Acrylic Wall Clocks',
        variant: 'Standard Atelier Edition • Custom Photo Uploaded',
        price: 999,
        quantity: 1,
        image: '/assets/clocks/clock-04-heart-shape-acrylic-wall-clock.jpg',
      },
    ],
    subtotal: 1998,
    coinsRedeemed: 0,
    totalPaid: 1998,
    paymentMethod: 'UPI / Cards',
  },
  {
    orderId: 'LUM-2026-8395',
    customerName: 'Vikram & Sneha R.',
    customerPhone: '+91 97401 88210',
    customerCity: 'Bengaluru, KA',
    createdAt: '07 Dec 2026, 08:50 PM',
    status: 'Shipped',
    items: [
      {
        id: 'omgs-af-01-imperial-oak',
        title: 'Brushed Gold Aluminium Acrylic Frame',
        category: 'Aluminium Framed Acrylics',
        variant: 'Imperial Estate (18" × 24") • Scandinavian Oak • 4 Custom Photos Collage • Anniversary 2026',
        price: 3899,
        quantity: 1,
        image: '/assets/products/scandi-oak-frame.jpg',
      },
    ],
    subtotal: 3899,
    coinsRedeemed: 350,
    totalPaid: 3549,
    paymentMethod: 'UPI / Cards',
  },
  {
    orderId: 'LUM-2026-8381',
    customerName: 'Rohan Mehta',
    customerPhone: '+91 98715 22901',
    customerCity: 'New Delhi, DL',
    createdAt: '06 Dec 2026, 11:20 AM',
    status: 'Delivered',
    items: [
      {
        id: 'toy-p6',
        title: 'Mecha Bear Liquid Chrome Figurine',
        category: 'Art Toy Collectibles',
        variant: 'Mirror Chrome Lacquer Resin • 28cm Tall',
        price: 3999,
        quantity: 1,
        image: '/assets/products/art-toy-collector.jpg',
      },
    ],
    subtotal: 3999,
    coinsRedeemed: 0,
    totalPaid: 3999,
    paymentMethod: 'UPI / Cards',
  },
];

export const INITIAL_ADMIN_CUSTOMERS: AdminCustomer[] = [
  {
    id: 'cust-1',
    name: 'Deepak Atelier VIP',
    contact: '+91 98290 00112',
    city: 'Jaipur, RJ',
    ordersCount: 4,
    totalSpent: 9840,
    coinsBalance: 850,
    tier: 'VIP Gold',
    joinedAt: '25 Nov 2026',
  },
  {
    id: 'cust-2',
    name: 'Shree Bhagwan',
    contact: '+91 98290 44120',
    city: 'Jaipur, RJ',
    ordersCount: 2,
    totalSpent: 3298,
    coinsBalance: 420,
    tier: 'VIP Gold',
    joinedAt: '01 Dec 2026',
  },
  {
    id: 'cust-3',
    name: 'Ananya Sharma',
    contact: '+91 98112 73019',
    city: 'Mumbai, MH',
    ordersCount: 3,
    totalSpent: 5490,
    coinsBalance: 510,
    tier: 'Collector',
    joinedAt: '19 Nov 2026',
  },
  {
    id: 'cust-4',
    name: 'Vikram & Sneha R.',
    contact: '+91 97401 88210',
    city: 'Bengaluru, KA',
    ordersCount: 2,
    totalSpent: 7198,
    coinsBalance: 640,
    tier: 'VIP Gold',
    joinedAt: '12 Nov 2026',
  },
  {
    id: 'cust-5',
    name: 'Rohan Mehta',
    contact: '+91 98715 22901',
    city: 'New Delhi, DL',
    ordersCount: 1,
    totalSpent: 3999,
    coinsBalance: 400,
    tier: 'Collector',
    joinedAt: '05 Dec 2026',
  },
];

export function buildInitialAdminProducts(): AdminProductRecord[] {
  return ALL_PRODUCTS.map((p, idx) => ({
    ...p,
    inStock: true,
    stockQty: 18 + ((idx * 7) % 42),
    featured: idx < 12 || p.category === 'wall-clocks',
  }));
}

export function loadAdminOrders(): AdminOrder[] {
  if (typeof window === 'undefined') return INITIAL_ADMIN_ORDERS;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.orders);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_ADMIN_ORDERS;
}

export function saveAdminOrders(orders: AdminOrder[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.orders, JSON.stringify(orders));
  } catch {}
}

export function loadAdminProducts(): AdminProductRecord[] {
  const defaults = buildInitialAdminProducts();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.products);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminProductRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Ensure any newly added catalog products (like wall clocks) merge cleanly
        const existingIds = new Set(parsed.map((p) => p.id));
        const missingDefaults = defaults.filter((d) => !existingIds.has(d.id));
        return [...missingDefaults, ...parsed];
      }
    }
  } catch {}
  return defaults;
}

export function saveAdminProducts(products: AdminProductRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.products, JSON.stringify(products));
  } catch {}
}

export function loadAdminCustomers(): AdminCustomer[] {
  if (typeof window === 'undefined') return INITIAL_ADMIN_CUSTOMERS;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.customers);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_ADMIN_CUSTOMERS;
}

export function saveAdminCustomers(customers: AdminCustomer[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.customers, JSON.stringify(customers));
  } catch {}
}

export function loadAdminSettings(): AdminStoreSettings {
  if (typeof window === 'undefined') return INITIAL_ADMIN_SETTINGS;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.settings);
    if (raw) return { ...INITIAL_ADMIN_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return INITIAL_ADMIN_SETTINGS;
}

export function saveAdminSettings(settings: AdminStoreSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {}
}

/**
 * Called by CartDrawer when a customer completes an order so it appears live in /admin Orders tab!
 */
export function recordOrderFromCart(
  cartItems: CartItem[],
  subtotal: number,
  coinsRedeemed: number,
  totalPaid: number
): AdminOrder {
  const newOrder: AdminOrder = {
    orderId: `LUM-2026-${Math.floor(8500 + Math.random() * 1400)}`,
    customerName: 'Boutique Web Customer',
    customerPhone: '+91 98XXX XXXXX',
    customerCity: 'Pan-India Express',
    createdAt: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    status: 'Pending',
    items: cartItems.map((it) => ({
      id: it.id,
      title: it.title,
      category: it.category,
      variant: it.variant,
      price: it.price,
      quantity: it.quantity,
      image: it.image,
    })),
    subtotal,
    coinsRedeemed,
    totalPaid,
    paymentMethod: totalPaid === 0 ? 'Lumina Coins' : 'UPI / Cards',
    notes: 'Placed directly from Storefront Checkout',
  };

  const current = loadAdminOrders();
  saveAdminOrders([newOrder, ...current]);
  return newOrder;
}
