'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Users,
  Settings,
  Store,
  Crown,
  Menu,
  X,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  AdminOrder,
  AdminOrderStatus,
  AdminProductRecord,
  AdminCustomer,
  AdminStoreSettings,
  loadAdminOrders,
  saveAdminOrders,
  loadAdminProducts,
  saveAdminProducts,
  loadAdminCustomers,
  saveAdminCustomers,
  loadAdminSettings,
  saveAdminSettings,
  buildInitialAdminProducts,
  INITIAL_ADMIN_ORDERS,
  INITIAL_ADMIN_CUSTOMERS,
  INITIAL_ADMIN_SETTINGS,
  ADMIN_STORAGE_KEYS,
} from '@/admin/admin-store';
import { AdminDashboardTab } from '@/admin/components/AdminDashboardTab';
import { AdminOrdersTab } from '@/admin/components/AdminOrdersTab';
import { AdminProductsTab } from '@/admin/components/AdminProductsTab';
import { AdminCategoriesTab } from '@/admin/components/AdminCategoriesTab';
import { AdminCustomersTab } from '@/admin/components/AdminCustomersTab';
import { AdminSettingsTab } from '@/admin/components/AdminSettingsTab';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import '@/admin/admin.css';

type AdminTab = 'dashboard' | 'orders' | 'products' | 'categories' | 'customers' | 'settings';

export const AdminPanelApp: React.FC = () => {
  const { wishlistCount, coins, customPhoto } = useCart();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [orders, setOrders] = useState<AdminOrder[]>(INITIAL_ADMIN_ORDERS);
  const [products, setProducts] = useState<AdminProductRecord[]>(() =>
    buildInitialAdminProducts()
  );
  const [customers, setCustomers] = useState<AdminCustomer[]>(INITIAL_ADMIN_CUSTOMERS);
  const [settings, setSettings] = useState<AdminStoreSettings>(INITIAL_ADMIN_SETTINGS);

  const [isLocked, setIsLocked] = useState(false);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState(false);

  // Hydrate persisted admin data on client mount
  useEffect(() => {
    setOrders(loadAdminOrders());
    setProducts(loadAdminProducts());
    setCustomers(loadAdminCustomers());
    const loadedSettings = loadAdminSettings();
    setSettings(loadedSettings);
    if (loadedSettings.adminPinEnabled) {
      setIsLocked(true);
    }
  }, []);

  const handleUpdateOrderStatus = (orderId: string, status: AdminOrderStatus) => {
    const next = orders.map((o) => (o.orderId === orderId ? { ...o, status } : o));
    setOrders(next);
    saveAdminOrders(next);
  };

  const handleDeleteOrder = (orderId: string) => {
    const next = orders.filter((o) => o.orderId !== orderId);
    setOrders(next);
    saveAdminOrders(next);
  };

  const handleSaveProduct = (prod: AdminProductRecord) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === prod.id);
      const next = exists
        ? prev.map((p) => (p.id === prod.id ? prod : p))
        : [prod, ...prev];
      saveAdminProducts(next);
      return next;
    });
  };

  const handleDeleteProduct = (id: string) => {
    const next = products.filter((p) => p.id !== id);
    setProducts(next);
    saveAdminProducts(next);
  };

  const handleUpdateCustomerCoins = (customerId: string, delta: number) => {
    const next = customers.map((c) =>
      c.id === customerId
        ? { ...c, coinsBalance: Math.max(0, c.coinsBalance + delta) }
        : c
    );
    setCustomers(next);
    saveAdminCustomers(next);
  };

  const handleSaveSettings = (nextSettings: AdminStoreSettings) => {
    setSettings(nextSettings);
    saveAdminSettings(nextSettings);
  };

  const handleResetAllData = () => {
    Object.values(ADMIN_STORAGE_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
    const freshProds = buildInitialAdminProducts();
    setOrders(INITIAL_ADMIN_ORDERS);
    setProducts(freshProds);
    setCustomers(INITIAL_ADMIN_CUSTOMERS);
    setSettings(INITIAL_ADMIN_SETTINGS);
  };

  const pendingBadge = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Printing & Framing'
  ).length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders & Proofs', icon: ShoppingBag, badge: pendingBadge },
    { id: 'products', label: 'Products Catalog', icon: Package, badge: products.length },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'customers', label: 'Customers & Coins', icon: Users },
    { id: 'settings', label: 'Settings & Backup', icon: Settings },
  ];

  const tabTitles: Record<AdminTab, string> = {
    dashboard: 'Executive Atelier Overview',
    orders: 'Custom Orders & Print Proofs',
    products: 'Catalog, Wall Clocks & Inventory',
    categories: 'Boutique Categories',
    customers: 'Customers, Wishlist & Gift Coins',
    settings: 'Store Settings & Security',
  };

  if (isLocked) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #f8f5ef 100%)',
          padding: 20,
        }}
      >
        <div
          className="admin-panel-card"
          style={{ maxWidth: 380, width: '100%', textAlign: 'center', padding: 28 }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#fef3c7',
              border: '1.5px solid #f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              color: '#92400e',
            }}
          >
            <Lock className="w-5 h-5" />
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 800 }}>
            Admin Panel Locked
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#78716c' }}>
            Enter Admin PIN to access {settings.storeName} controls.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (pinAttempt === settings.adminPin) {
                sounds.playChime();
                setIsLocked(false);
                setPinError(false);
                setPinAttempt('');
              } else {
                setPinError(true);
              }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            <input
              type="password"
              value={pinAttempt}
              onChange={(e) => {
                setPinAttempt(e.target.value);
                setPinError(false);
              }}
              placeholder="Enter PIN (default: 1234)"
              className="admin-field-input"
              style={{ textAlign: 'center', fontSize: 15, letterSpacing: 4 }}
              autoFocus
            />
            {pinError && (
              <span style={{ fontSize: 11.5, color: '#be123c', fontWeight: 700 }}>
                Incorrect PIN. Try again.
              </span>
            )}
            <button type="submit" className="admin-btn-primary">
              <Unlock className="w-4 h-4" />
              <span>Unlock Dashboard</span>
            </button>
            <Link href="/" className="admin-link-btn" style={{ justifyContent: 'center' }}>
              ← Return to Storefront
            </Link>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell-root">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            zIndex: 55,
          }}
        />
      )}

      {/* Left Dark Luxury Sidebar */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="admin-brand-box">
          <div className="admin-brand-mark">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <div className="admin-brand-title">LUMINA ADMIN</div>
            <div className="admin-brand-sub">Atelier Command Center</div>
          </div>
        </div>

        <nav className="admin-nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sounds.playPop(500);
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`admin-nav-item ${active ? 'active' : ''}`}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="admin-nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          {settings.adminPinEnabled && (
            <button
              type="button"
              onClick={() => setIsLocked(true)}
              className="admin-store-back-btn"
              style={{ cursor: 'pointer', width: '100%' }}
            >
              <Lock className="w-4 h-4" />
              <span>Lock Admin</span>
            </button>
          )}
          <Link href="/" className="admin-store-back-btn">
            <Store className="w-4 h-4" />
            <span>Back to Live Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main-area">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="admin-icon-btn md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1c1917' }}>
                {tabTitles[activeTab]}
              </h1>
              <span style={{ fontSize: 11.5, color: '#78716c', fontWeight: 600 }}>
                {settings.storeName} • {orders.length} Orders • {products.length} Products
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link href="/shop?category=wall-clocks" className="admin-link-btn">
              <span>Clocks</span>
            </Link>
            <Link href="/" className="admin-btn-primary" style={{ textDecoration: 'none' }}>
              <Store className="w-3.5 h-3.5" />
              <span>Open Storefront</span>
            </Link>
          </div>
        </header>

        <main className="admin-content-pad">
          {activeTab === 'dashboard' && (
            <AdminDashboardTab
              orders={orders}
              products={products}
              customers={customers}
              wishlistCount={wishlistCount}
              liveCoins={coins}
              liveCustomPhoto={customPhoto}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              orders={orders}
              onUpdateStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsTab
              products={products}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab
              products={products}
              onFilterCategoryInProducts={() => setActiveTab('products')}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersTab
              customers={customers}
              onUpdateCustomerCoins={handleUpdateCustomerCoins}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              onSaveSettings={handleSaveSettings}
              orders={orders}
              products={products}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
};
