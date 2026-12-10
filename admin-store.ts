import { Product } from '@/lib/products-data';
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
  framedImage?: string;
  originalPhotos?: string[];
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
  paymentMethod: 'UPI / Cards' | 'COD' | 'HSCraft Coins';
  notes?: string;
}

export interface AdminProductRecord extends Product {
  inStock: boolean;
  stockQty: number;
  featured?: boolean;
  visibleOnSite?: boolean;
  subcategory?: string;
  productUrl?: string;
  sourcePage?: string;
  notes?: string;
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
  orders: 'hscraft_admin_orders_v1',
  products: 'hscraft_admin_products_v1',
  customers: 'hscraft_admin_customers_v1',
  settings: 'hscraft_admin_settings_v1',
};

export const INITIAL_ADMIN_SETTINGS: AdminStoreSettings = {
  storeName: 'HSCRAFT',
  announcementText: '',
  expressDispatchHours: 24,
  freeShippingAbove: 999,
  cashbackPercent: 10,
  adminPinEnabled: false,
  adminPin: '1234',
};

export const INITIAL_ADMIN_ORDERS: AdminOrder[] = [];

export const INITIAL_ADMIN_CUSTOMERS: AdminCustomer[] = [];

export function buildInitialAdminProducts(): AdminProductRecord[] {
  return [];
}

export function loadAdminOrders(): AdminOrder[] {
  if (typeof window === 'undefined') return INITIAL_ADMIN_ORDERS;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.orders);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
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
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.products);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminProductRecord[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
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
      if (Array.isArray(parsed)) return parsed;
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
    orderId: `HSC-2026-${Math.floor(8500 + Math.random() * 1400)}`,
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
    paymentMethod: totalPaid === 0 ? 'HSCraft Coins' : 'UPI / Cards',
    notes: 'Placed directly from Storefront Checkout',
  };

  const current = loadAdminOrders();
  saveAdminOrders([newOrder, ...current]);
  return newOrder;
}
