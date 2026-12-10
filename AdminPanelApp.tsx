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
  Menu,
  X,
  Lock,
  Unlock,
  Database,
  CheckCircle2,
  AlertCircle,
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
import {
  bulkImportProductsToFirestore,
  clearAllAdminFirestoreData,
  clearAllProductsFromFirestore,
  deleteOrderFromFirestore,
  deleteProductFromFirestore,
  deleteProductsBatchFromFirestore,
  saveProductToFirestore,
  saveSettingsToFirestore,
  subscribeAdminCustomers,
  subscribeAdminOrders,
  subscribeAdminProducts,
  subscribeAdminSettings,
  updateCustomerCoinsInFirestore,
  updateOrderStatusInFirestore,
} from '@/lib/firebase-admin';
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

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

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
  const [firebaseStatus, setFirebaseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const [isSavingFirebase, setIsSavingFirebase] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // Hydrate from local cache, then subscribe live to Firebase Firestore
  useEffect(() => {
    setOrders(loadAdminOrders());
    setProducts(loadAdminProducts());
    setCustomers(loadAdminCustomers());
    const loadedSettings = loadAdminSettings();
    setSettings(loadedSettings);
    if (loadedSettings.adminPinEnabled) {
      setIsLocked(true);
    }

    const handleFbError = (err: Error) => {
      setFirebaseStatus('error');
      setFirebaseError(err.message || 'Firebase Firestore connection error');
    };

    const unsubProducts = subscribeAdminProducts((items) => {
      setProducts(items);
      saveAdminProducts(items);
      setFirebaseStatus('connected');
      setFirebaseError(null);
    }, handleFbError);

    const unsubOrders = subscribeAdminOrders((items) => {
      setOrders(items);
      saveAdminOrders(items);
      setFirebaseStatus('connected');
    }, handleFbError);

    const unsubCustomers = subscribeAdminCustomers((items) => {
      setCustomers(items);
      saveAdminCustomers(items);
      setFirebaseStatus('connected');
    }, handleFbError);

    const unsubSettings = subscribeAdminSettings((loaded) => {
      setSettings(loaded);
      saveAdminSettings(loaded);
      if (loaded.adminPinEnabled) {
        setIsLocked(true);
      }
      setFirebaseStatus('connected');
    }, handleFbError);

    return () => {
      unsubProducts();
      unsubOrders();
      unsubCustomers();
      unsubSettings();
    };
  }, []);

  const reportWriteError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : 'Failed to save to Firebase';
    setFirebaseStatus('error');
    setFirebaseError(msg);
    showToast(msg, 'error');
  };

  const handleUpdateOrderStatus = async (orderId: string, status: AdminOrderStatus) => {
    const next = orders.map((o) => (o.orderId === orderId ? { ...o, status } : o));
    setOrders(next);
    saveAdminOrders(next);
    try {
      await updateOrderStatusInFirestore(orderId, status);
      showToast(`Order ${orderId} updated to "${status}"`);
    } catch (err) {
      reportWriteError(err);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setIsSavingFirebase(true);
    try {
      await deleteOrderFromFirestore(orderId);
      const next = orders.filter((o) => o.orderId !== orderId);
      setOrders(next);
      saveAdminOrders(next);
      showToast(`Order ${orderId} deleted`);
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleSaveProduct = async (prod: AdminProductRecord) => {
    const previous = products.find((p) => p.id === prod.id);
    setIsSavingFirebase(true);
    setFirebaseError(null);
    try {
      await saveProductToFirestore(prod, previous);
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === prod.id);
        const next = exists
          ? prev.map((p) => (p.id === prod.id ? prod : p))
          : [prod, ...prev];
        saveAdminProducts(next);
        return next;
      });
      setFirebaseStatus('connected');
      const prevVis = previous ? previous.visibleOnSite !== false : true;
      const nextVis = prod.visibleOnSite !== false;
      if (previous && prevVis !== nextVis) {
        showToast(
          nextVis
            ? `"${prod.title}" is now visible on website`
            : `"${prod.title}" hidden from website`
        );
      } else {
        showToast(
          previous
            ? `Product "${prod.title}" updated successfully`
            : `Product "${prod.title}" saved to Firebase`
        );
      }
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    setIsSavingFirebase(true);
    try {
      await deleteProductFromFirestore(target);
      const next = products.filter((p) => p.id !== id);
      setProducts(next);
      saveAdminProducts(next);
      showToast(`Product "${target.title}" deleted`);
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleDeleteSelectedProducts = async (ids: string[]) => {
    const idSet = new Set(ids);
    const targets = products.filter((p) => idSet.has(p.id));
    if (targets.length === 0) return;
    setIsSavingFirebase(true);
    try {
      await deleteProductsBatchFromFirestore(targets);
      const next = products.filter((p) => !idSet.has(p.id));
      setProducts(next);
      saveAdminProducts(next);
      showToast(`Deleted ${targets.length} selected product(s)`);
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleImportProducts = async (
    imported: AdminProductRecord[],
    mode: 'merge' | 'replace'
  ) => {
    setIsSavingFirebase(true);
    setFirebaseError(null);
    try {
      await bulkImportProductsToFirestore(imported, mode);
      setProducts((prev) => {
        const dedupedImported = new Map<string, AdminProductRecord>();
        imported.forEach((item) => {
          dedupedImported.set(item.id, item);
        });

        let next: AdminProductRecord[];
        if (mode === 'replace') {
          next = Array.from(dedupedImported.values());
        } else {
          const updatedExisting = prev.map((existing) =>
            dedupedImported.has(existing.id) ? dedupedImported.get(existing.id)! : existing
          );
          const existingIds = new Set(prev.map((p) => p.id));
          const brandNew = Array.from(dedupedImported.values()).filter(
            (item) => !existingIds.has(item.id)
          );
          next = [...brandNew, ...updatedExisting];
        }

        saveAdminProducts(next);
        return next;
      });
      setFirebaseStatus('connected');
      showToast(`${imported.length} product(s) imported and saved to Firebase`);
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleClearAllProducts = async () => {
    setIsSavingFirebase(true);
    try {
      await clearAllProductsFromFirestore();
      setProducts([]);
      saveAdminProducts([]);
      showToast('All products deleted from Firebase');
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleUpdateCustomerCoins = async (customerId: string, delta: number) => {
    let updatedBalance = 0;
    let custName = 'Customer';
    const next = customers.map((c) => {
      if (c.id === customerId) {
        updatedBalance = Math.max(0, c.coinsBalance + delta);
        custName = c.name;
        return { ...c, coinsBalance: updatedBalance };
      }
      return c;
    });
    setCustomers(next);
    saveAdminCustomers(next);
    try {
      await updateCustomerCoinsInFirestore(customerId, updatedBalance);
      showToast(`Updated ${custName} wallet (+${delta} coins)`);
    } catch (err) {
      reportWriteError(err);
    }
  };

  const handleSaveSettings = async (nextSettings: AdminStoreSettings) => {
    setIsSavingFirebase(true);
    try {
      await saveSettingsToFirestore(nextSettings);
      setSettings(nextSettings);
      saveAdminSettings(nextSettings);
      showToast('Store settings saved to Firebase');
    } catch (err) {
      reportWriteError(err);
    } finally {
      setIsSavingFirebase(false);
    }
  };

  const handleResetAllData = async () => {
    setIsSavingFirebase(true);
    try {
      await clearAllAdminFirestoreData();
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
      showToast('All admin data cleared from Firebase');
    } catch (err) {
      reportWriteError(err);
      throw err;
    } finally {
      setIsSavingFirebase(false);
    }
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
    dashboard: 'HSCraft Overview',
    orders: 'Custom Orders & Print Proofs',
    products: 'Catalog, Wall Clocks & Inventory',
    categories: 'Storefront Categories',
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
          background: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #f8fafc 100%)',
          padding: 20,
        }}
      >
        <div
          className="admin-panel-card"
          style={{ maxWidth: 380, width: '100%', textAlign: 'center', padding: 28 }}
        >
          <img
            src="/logo-light.png"
            alt="HSCraft"
            style={{
              height: 64,
              width: 'auto',
              objectFit: 'contain',
              margin: '0 auto 12px',
              display: 'block',
            }}
          />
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
            <img
              src="/logo-light.png"
              alt="HSCraft Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>
          <div>
            <div className="admin-brand-title">HSCRAFT ADMIN</div>
            <div className="admin-brand-sub">Admin Command Center</div>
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
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                background:
                  firebaseStatus === 'connected'
                    ? '#ecfdf5'
                    : firebaseStatus === 'error'
                      ? '#fff1f2'
                      : '#eef2ff',
                border:
                  firebaseStatus === 'connected'
                    ? '1px solid #a7f3d0'
                    : firebaseStatus === 'error'
                      ? '1px solid #fecdd3'
                      : '1px solid #c7d2fe',
                color:
                  firebaseStatus === 'connected'
                    ? '#047857'
                    : firebaseStatus === 'error'
                      ? '#be123c'
                      : '#4338ca',
              }}
              title={firebaseError || 'Synced with Firebase Firestore (hscraftwebsite-ecfa5)'}
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                {isSavingFirebase
                  ? 'Saving to Firebase...'
                  : firebaseStatus === 'connected'
                    ? 'Firebase Live'
                    : firebaseStatus === 'error'
                      ? 'Firebase Error'
                      : 'Connecting Firebase...'}
              </span>
            </span>

            <Link href="http://localhost:3000" target="_blank" className="admin-btn-primary" style={{ textDecoration: 'none' }}>
              <Store className="w-3.5 h-3.5" />
              <span>Open Storefront</span>
            </Link>
          </div>
        </header>

        <main className="admin-content-pad">
          {firebaseError && (
            <div
              style={{
                marginBottom: 16,
                padding: '12px 16px',
                borderRadius: 12,
                background: '#fff1f2',
                border: '1px solid #fecdd3',
                color: '#be123c',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              Firebase Firestore Error: {firebaseError}. Please verify Firestore Database Rules in Firebase Console allow read/write access.
            </div>
          )}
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
              onDeleteSelectedProducts={handleDeleteSelectedProducts}
              onImportProducts={handleImportProducts}
              onClearAllProducts={handleClearAllProducts}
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
              products={products}
              onUpdateCustomerCoins={handleUpdateCustomerCoins}
              onNotify={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              onSaveSettings={handleSaveSettings}
              orders={orders}
              products={products}
              onResetAllData={handleResetAllData}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Global Toast Notifications */}
      {toasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 220,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            maxWidth: 380,
            width: 'calc(100vw - 40px)',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((toast) => {
            const isErr = toast.type === 'error';
            return (
              <div
                key={toast.id}
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: isErr ? '#fff1f2' : '#ecfdf5',
                  border: `1px solid ${isErr ? '#fecdd3' : '#a7f3d0'}`,
                  color: isErr ? '#be123c' : '#065f46',
                  boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isErr ? (
                    <AlertCircle className="w-4 h-4" style={{ flexShrink: 0 }} />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" style={{ flexShrink: 0 }} />
                  )}
                  <span>{toast.message}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'inherit',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'inline-flex',
                  }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
