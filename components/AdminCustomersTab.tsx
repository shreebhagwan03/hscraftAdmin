'use client';

import React, { useState } from 'react';
import { Coins, Plus, Heart, ShoppingBag, UserCheck } from 'lucide-react';
import { AdminCustomer, AdminProductRecord } from '@/admin/admin-store';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';

interface AdminCustomersTabProps {
  customers: AdminCustomer[];
  products: AdminProductRecord[];
  onUpdateCustomerCoins: (customerId: string, delta: number) => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  customers,
  products,
  onUpdateCustomerCoins,
  onNotify,
}) => {
  const { coins, addCoins, wishlist, cart } = useCart();
  const [bonusAmount, setBonusAmount] = useState(100);
  const [bonusNote, setBonusNote] = useState('Admin VIP Loyalty Bonus');

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live Storefront Wallet Sync + Wishlist & Cart Demand */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
        }}
      >
        {/* Live Storefront Wallet Control */}
        <div className="admin-panel-card">
          <div className="admin-card-header">
            <div>
              <h3>Live Customer Wallet (HSCraft Coins)</h3>
              <p>Directly grants bonus coins to the active storefront profile</p>
            </div>
            <Coins className="w-5 h-5 text-indigo-600" />
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
              border: '1px solid #c7d2fe',
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#3730a3' }}>
              Active Storefront Balance
            </span>
            <span style={{ fontSize: '1.35rem', fontWeight: 900, color: '#4338ca' }}>
              {coins.toLocaleString('en-IN')} Coins (₹{coins})
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="number"
              min={10}
              max={5000}
              value={bonusAmount}
              onChange={(e) => setBonusAmount(Number(e.target.value) || 0)}
              className="admin-field-input"
              style={{ width: 95 }}
            />
            <input
              type="text"
              value={bonusNote}
              onChange={(e) => setBonusNote(e.target.value)}
              className="admin-field-input"
              style={{ flex: 1, minWidth: 140 }}
              placeholder="Reason / Note"
            />
            <button
              type="button"
              onClick={() => {
                if (bonusAmount > 0) {
                  sounds.playChime();
                  addCoins(bonusAmount, bonusNote || 'Admin Bonus Credit');
                  if (onNotify) {
                    onNotify(`Credited +${bonusAmount} HSCraft Coins`);
                  }
                }
              }}
              className="admin-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Credit Coins</span>
            </button>
          </div>
        </div>

        {/* Live Storefront Wishlist & Active Cart Snapshot */}
        <div className="admin-panel-card">
          <div className="admin-card-header">
            <div>
              <h3>Live Cart & Wishlist Demand</h3>
              <p>Real-time items currently saved or in checkout bag</p>
            </div>
            <Heart className="w-5 h-5 text-rose-500" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: 10,
                background: '#faf8f5',
                border: '1px solid #e7e5e4',
                fontSize: 12.5,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                Active Cart Items
              </span>
              <strong style={{ color: '#4338ca' }}>
                {cart.reduce((s, c) => s + c.quantity, 0)} items (₹
                {cart.reduce((s, c) => s + c.price * c.quantity, 0).toLocaleString('en-IN')})
              </strong>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: 10,
                background: '#faf8f5',
                border: '1px solid #e7e5e4',
                fontSize: 12.5,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <Heart className="w-4 h-4 text-rose-500" />
                Wishlisted Items
              </span>
              <strong style={{ color: '#be123c' }}>{wishlist.length} saved</strong>
            </div>

            {wishlistedProducts.length > 0 && (
              <div style={{ fontSize: 11.5, color: '#57534e' }}>
                Saved: {wishlistedProducts.map((w) => w.title).join(', ')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>VIP Customers Directory ({customers.length})</h3>
            <p>View customer order history, tiers, and reward wallet credits</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>City</th>
                <th>Tier</th>
                <th>Orders / Spent</th>
                <th>Coins</th>
                <th>Reward Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: '#78716c' }}>
                    No customers recorded yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            background: '#eef2ff',
                            border: '1px solid #6366f1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#4338ca',
                            fontWeight: 800,
                            fontSize: 12,
                          }}
                        >
                          {c.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#1c1917' }}>{c.name}</div>
                          <div style={{ fontSize: 11, color: '#78716c' }}>{c.contact}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#44403c' }}>{c.city}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 800,
                          background: c.tier === 'VIP Gold' ? '#eef2ff' : '#f1f5f9',
                          color: c.tier === 'VIP Gold' ? '#4338ca' : '#475569',
                          border: '1px solid #c7d2fe',
                        }}
                      >
                        <UserCheck className="w-3 h-3" />
                        {c.tier}
                      </span>
                    </td>
                    <td>
                      <strong>{c.ordersCount} orders</strong> • ₹
                      {c.totalSpent.toLocaleString('en-IN')}
                    </td>
                    <td style={{ fontWeight: 800, color: '#4338ca' }}>
                      {c.coinsBalance} Coins
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playPop(540);
                          onUpdateCustomerCoins(c.id, 100);
                        }}
                        className="admin-btn-secondary"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                      >
                        +100 Bonus Coins
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
