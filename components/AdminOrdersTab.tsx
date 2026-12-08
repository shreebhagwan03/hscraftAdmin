'use client';

import React, { useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  X,
  Download,
  CheckCircle2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { AdminOrder, AdminOrderStatus } from '@/admin/admin-store';
import { sounds } from '@/lib/audio';

interface AdminOrdersTabProps {
  orders: AdminOrder[];
  onUpdateStatus: (orderId: string, status: AdminOrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
}

const ORDER_STATUSES: AdminOrderStatus[] = [
  'Pending',
  'Printing & Framing',
  'Quality Check',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  onUpdateStatus,
  onDeleteOrder,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminOrderStatus>('ALL');
  const [inspectOrder, setInspectOrder] = useState<AdminOrder | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      o.orderId.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerCity.toLowerCase().includes(q) ||
      o.items.some(
        (it) =>
          it.title.toLowerCase().includes(q) || it.variant.toLowerCase().includes(q)
      )
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Filter Toolbar */}
      <div className="admin-panel-card" style={{ padding: '14px 18px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div className="admin-search-box" style={{ minWidth: 260, flex: 1, maxWidth: 420 }}>
            <Search className="w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, customer, product or Name/DOB note..."
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`admin-filter-pill ${statusFilter === 'ALL' ? 'active' : ''}`}
            >
              All ({orders.length})
            </button>
            {ORDER_STATUSES.map((st) => {
              const cnt = orders.filter((o) => o.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`admin-filter-pill ${statusFilter === st ? 'active' : ''}`}
                >
                  {st} ({cnt})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Orders & Custom Print Queue ({filtered.length})</h3>
            <p>Update production status, inspect uploaded customer photos & Name/DOB inscriptions</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID & Date</th>
                <th>Customer</th>
                <th>Items & Custom Details</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: '#78716c' }}>
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
                  <tr key={ord.orderId}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#78350f' }}>
                        {ord.orderId}
                      </div>
                      <div style={{ fontSize: 11, color: '#78716c' }}>{ord.createdAt}</div>
                    </td>

                    <td>
                      <div style={{ fontWeight: 700, color: '#1c1917' }}>{ord.customerName}</div>
                      <div style={{ fontSize: 11, color: '#78716c' }}>
                        {ord.customerPhone} • {ord.customerCity}
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {ord.items[0]?.image && (
                          <img
                            src={ord.items[0].image}
                            alt={ord.items[0].title}
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 8,
                              objectFit: 'cover',
                              border: '1px solid rgba(180, 140, 54, 0.25)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: '#1c1917', fontSize: 12.5 }}>
                            {ord.items.reduce((s, it) => s + it.quantity, 0)} item(s):{' '}
                            {ord.items[0]?.title}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: '#78716c',
                              maxWidth: 320,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                            title={ord.items[0]?.variant}
                          >
                            {ord.items[0]?.variant}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ fontWeight: 800, color: '#1c1917' }}>
                        ₹{ord.totalPaid.toLocaleString('en-IN')}
                      </div>
                      {ord.coinsRedeemed > 0 && (
                        <div style={{ fontSize: 10.5, color: '#059669', fontWeight: 700 }}>
                          -{ord.coinsRedeemed} Coins used
                        </div>
                      )}
                    </td>

                    <td>
                      <select
                        value={ord.status}
                        onChange={(e) => {
                          sounds.playPop(500);
                          onUpdateStatus(ord.orderId, e.target.value as AdminOrderStatus);
                        }}
                        className="admin-status-select"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playPop(520);
                            setInspectOrder(ord);
                          }}
                          className="admin-icon-btn"
                          title="Inspect Custom Print Proof & Items"
                        >
                          <Eye className="w-4 h-4 text-amber-700" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playPop(400);
                            onDeleteOrder(ord.orderId);
                          }}
                          className="admin-icon-btn danger"
                          title="Delete Order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Custom Print Proof Modal */}
      {inspectOrder && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setInspectOrder(null)}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 680 }}
          >
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  Order Proof: {inspectOrder.orderId}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#78716c' }}>
                  {inspectOrder.customerName} • {inspectOrder.customerPhone} •{' '}
                  {inspectOrder.customerCity}
                </p>
              </div>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setInspectOrder(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
              {inspectOrder.items.map((it, idx) => (
                <div
                  key={`${it.id}-${idx}`}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: 12,
                    borderRadius: 12,
                    background: '#faf8f5',
                    border: '1px solid rgba(180, 140, 54, 0.25)',
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={it.image}
                    alt={it.title}
                    style={{
                      width: 90,
                      height: 90,
                      borderRadius: 10,
                      objectFit: 'contain',
                      background: '#ffffff',
                      border: '1px solid #e7e5e4',
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917' }}>
                      {it.title} (×{it.quantity})
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        padding: '6px 10px',
                        borderRadius: 8,
                        background: '#ffffff',
                        border: '1px dashed rgba(180, 140, 54, 0.4)',
                        fontSize: 12,
                        color: '#78350f',
                        fontWeight: 600,
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5 inline mr-1 text-amber-600" />
                      {it.variant}
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ fontWeight: 800, color: '#b45309' }}>
                        ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                      </span>
                      <a
                        href={it.image}
                        download={`${inspectOrder.orderId}-item-${idx + 1}.jpg`}
                        className="admin-link-btn"
                        style={{ fontSize: 11 }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Photo Proof</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid #e7e5e4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1c1917' }}>
                Paid: <span style={{ color: '#b45309', fontWeight: 800 }}>₹{inspectOrder.totalPaid.toLocaleString('en-IN')}</span> ({inspectOrder.paymentMethod})
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="admin-btn-secondary"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Job Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(inspectOrder.orderId, 'Shipped');
                    setInspectOrder({ ...inspectOrder, status: 'Shipped' });
                    sounds.playChime();
                  }}
                  className="admin-btn-primary"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Shipped</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
