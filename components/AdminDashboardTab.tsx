'use client';

import React from 'react';
import Link from 'next/link';
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  Sparkles,
  TrendingUp,
  ArrowUpRight,
  Clock,
  Heart,
  Coins,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AdminOrder,
  AdminProductRecord,
  AdminCustomer,
} from '@/admin/admin-store';
import { CATEGORIES } from '@/lib/products-data';

interface AdminDashboardTabProps {
  orders: AdminOrder[];
  products: AdminProductRecord[];
  customers: AdminCustomer[];
  wishlistCount: number;
  liveCoins: number;
  liveCustomPhoto: string | null;
  onNavigateTab: (tab: 'orders' | 'products' | 'categories' | 'customers') => void;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const AdminDashboardTab: React.FC<AdminDashboardTabProps> = ({
  orders,
  products,
  customers,
  wishlistCount,
  liveCoins,
  liveCustomPhoto,
  onNavigateTab,
}) => {
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPaid, 0);
  const pendingOrders = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Printing & Framing'
  ).length;
  const clocksCount = products.filter((p) => p.category === 'wall-clocks').length;

  const weeklyData = WEEK_DAYS.map((day, idx) => {
    const jsDay = (idx + 1) % 7; // Mon=1 .. Sun=0
    const matching = orders.filter((o) => {
      if (o.status === 'Cancelled') return false;
      const parsed = new Date(o.createdAt);
      return !Number.isNaN(parsed.getTime()) && parsed.getDay() === jsDay;
    });
    return {
      day,
      revenue: matching.reduce((sum, o) => sum + o.totalPaid, 0),
      orders: matching.length,
    };
  });
  const maxWeekRev = Math.max(1, ...weeklyData.map((d) => d.revenue));

  const categoryBreakdown = CATEGORIES.slice(0, 6).map((cat) => {
    const count = products.filter((p) => p.category === cat.id).length;
    return { id: cat.id, name: cat.name, count };
  });

  const statusColorMap: Record<string, { bg: string; text: string; border: string }> = {
    Pending: { bg: '#eef2ff', text: '#4338ca', border: '#c7d2fe' },
    'Printing & Framing': { bg: '#e0f2fe', text: '#0369a1', border: '#7dd3fc' },
    'Quality Check': { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe' },
    Shipped: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
    Delivered: { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
    Cancelled: { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Top KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
        }}
      >
        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Store Order Revenue</span>
            <div className="admin-kpi-ico indigo">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-kpi-value">₹{totalRevenue.toLocaleString('en-IN')}</div>
          <div className="admin-kpi-foot up">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{orders.length} orders tracked live</span>
          </div>
        </div>

        <div
          className="admin-kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigateTab('orders')}
        >
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Active Print Queue</span>
            <div className="admin-kpi-ico blue">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-kpi-value">{pendingOrders}</div>
          <div className="admin-kpi-foot">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>Pending / Framing orders</span>
          </div>
        </div>

        <div
          className="admin-kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigateTab('products')}
        >
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Catalog Products</span>
            <div className="admin-kpi-ico emerald">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-kpi-value">{products.length}</div>
          <div className="admin-kpi-foot">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Includes {clocksCount} Acrylic Clocks</span>
          </div>
        </div>

        <div
          className="admin-kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigateTab('customers')}
        >
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Customers & Wallet</span>
            <div className="admin-kpi-ico rose">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="admin-kpi-value">{customers.length} VIPs</div>
          <div className="admin-kpi-foot">
            <Coins className="w-3.5 h-3.5 text-indigo-600" />
            <span>Live Coins: {liveCoins} • Wishlisted: {wishlistCount}</span>
          </div>
        </div>
      </div>

      {/* Middle Analytics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.55fr) minmax(0, 1fr)',
          gap: 18,
        }}
        className="admin-two-col-grid"
      >
        {/* 7-Day Revenue Trend */}
        <div className="admin-panel-card">
          <div className="admin-card-header">
            <div>
              <h3>Weekly Atelier Sales</h3>
              <p>Revenue & custom frame/clock orders across the last 7 days</p>
            </div>
            <span className="admin-pill-badge">Live Overview</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 10,
              alignItems: 'end',
              height: 190,
              paddingTop: 18,
            }}
          >
            {weeklyData.map((d) => {
              const pct = d.revenue > 0 ? Math.round((d.revenue / maxWeekRev) * 100) : 0;
              return (
                <div
                  key={d.day}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    height: '100%',
                    justifyContent: 'flex-end',
                  }}
                >
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: d.revenue > 0 ? '#4338ca' : '#94a3b8' }}>
                    {d.revenue > 0 ? `₹${(d.revenue / 1000).toFixed(1)}k` : '₹0'}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 42,
                      height: d.revenue > 0 ? `${Math.max(18, pct * 0.72)}%` : '6px',
                      borderRadius: '10px 10px 4px 4px',
                      background: d.revenue > 0
                        ? 'linear-gradient(180deg, #818cf8 0%, #6366f1 65%, #4f46e5 100%)'
                        : '#e2e8f0',
                      boxShadow: d.revenue > 0 ? '0 6px 14px rgba(79, 70, 229, 0.2)' : 'none',
                      transition: 'height 0.4s ease',
                    }}
                    title={`${d.day}: ₹${d.revenue.toLocaleString('en-IN')} (${d.orders} orders)`}
                  />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#57534e' }}>
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Storefront Sync Snapshot */}
        <div className="admin-panel-card">
          <div className="admin-card-header">
            <div>
              <h3>Storefront Live Sync</h3>
              <p>Active custom photo & category inventory status</p>
            </div>
            <Link href="/shop" className="admin-link-btn">
              <span>View Store</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: 12,
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              marginBottom: 14,
            }}
          >
            {liveCustomPhoto ? (
              <img
                src={liveCustomPhoto}
                alt="Customer Active Photo"
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 10,
                  objectFit: 'cover',
                  border: '1.5px solid #6366f1',
                }}
              />
            ) : (
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 10,
                  background: '#eef2ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4f46e5',
                }}
              >
                <ImageIcon className="w-5 h-5" />
              </div>
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1c1917' }}>
                {liveCustomPhoto ? 'Customer Photo Synced Active' : 'No Global Photo Uploaded Yet'}
              </div>
              <div style={{ fontSize: 11.5, color: '#78716c' }}>
                {liveCustomPhoto
                  ? 'Live preview active across Frames, Clocks & Catalog'
                  : 'Waiting for customer photo upload on storefront'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {categoryBreakdown.map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                }}
              >
                <span style={{ fontWeight: 700, color: '#44403c' }}>{c.name}</span>
                <span
                  style={{
                    fontWeight: 800,
                    color: '#4338ca',
                    background: '#eef2ff',
                    padding: '2px 8px',
                    borderRadius: 999,
                    border: '1px solid #c7d2fe',
                  }}
                >
                  {c.count} items
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Recent Custom Orders</h3>
            <p>Latest customized frames, acrylic wall clocks, and collector gifts</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="admin-link-btn"
          >
            <span>Manage All Orders</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items & Custom Specs</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#78716c' }}>
                    No orders yet. Orders placed on the storefront will appear here.
                  </td>
                </tr>
              ) : (
                orders.slice(0, 5).map((ord) => {
                  const st = statusColorMap[ord.status] || statusColorMap.Pending;
                  return (
                    <tr key={ord.orderId}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: '#4338ca' }}>
                        {ord.orderId}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#1c1917' }}>{ord.customerName}</div>
                        <div style={{ fontSize: 11, color: '#78716c' }}>{ord.customerCity}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#1c1917' }}>
                          {ord.items[0]?.title}
                          {ord.items.length > 1 ? ` (+${ord.items.length - 1} more)` : ''}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: '#78716c',
                            maxWidth: 340,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {ord.items[0]?.variant}
                        </div>
                      </td>
                      <td style={{ fontWeight: 800, color: '#1c1917' }}>
                        ₹{ord.totalPaid.toLocaleString('en-IN')}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 800,
                            background: st.bg,
                            color: st.text,
                            border: `1px solid ${st.border}`,
                          }}
                        >
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
