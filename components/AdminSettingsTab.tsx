'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Download, RotateCcw, Check, Lock } from 'lucide-react';
import { AdminStoreSettings, AdminOrder, AdminProductRecord } from '@/admin/admin-store';
import { sounds } from '@/lib/audio';
import { ConfirmDeleteModal } from '@/admin/components/ConfirmDeleteModal';

interface AdminSettingsTabProps {
  settings: AdminStoreSettings;
  onSaveSettings: (s: AdminStoreSettings) => Promise<void> | void;
  orders: AdminOrder[];
  products: AdminProductRecord[];
  onResetAllData: () => Promise<void> | void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSaveSettings,
  orders,
  products,
  onResetAllData,
  onNotify,
}) => {
  const [form, setForm] = useState<AdminStoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showConfirmClearAll, setShowConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(form);
    sounds.playChime();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: form,
      ordersCount: orders.length,
      productsCount: products.length,
      orders,
      products,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hscraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    sounds.playPop(520);
    if (onNotify) {
      onNotify('Backup JSON downloaded');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 820 }}>
      <form onSubmit={handleSubmit} className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Storefront & Admin Configuration</h3>
            <p>Manage dispatch SLA, gift coin cashback %, and Admin PIN lock</p>
          </div>
          <Shield className="w-5 h-5 text-indigo-600" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="admin-field-label">Store Brand Name</label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="admin-field-input"
            />
          </div>

          <div>
            <label className="admin-field-label">Header Announcement Banner</label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="admin-field-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div>
              <label className="admin-field-label">Express Dispatch (Hours)</label>
              <input
                type="number"
                value={form.expressDispatchHours}
                onChange={(e) =>
                  setForm({ ...form, expressDispatchHours: Number(e.target.value) || 24 })
                }
                className="admin-field-input"
              />
            </div>
            <div>
              <label className="admin-field-label">Free Shipping Above (₹)</label>
              <input
                type="number"
                value={form.freeShippingAbove}
                onChange={(e) =>
                  setForm({ ...form, freeShippingAbove: Number(e.target.value) || 0 })
                }
                className="admin-field-input"
              />
            </div>
            <div>
              <label className="admin-field-label">Coin Cashback (%)</label>
              <input
                type="number"
                value={form.cashbackPercent}
                onChange={(e) =>
                  setForm({ ...form, cashbackPercent: Number(e.target.value) || 0 })
                }
                className="admin-field-input"
              />
            </div>
          </div>

          {/* Optional PIN Lock */}
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                fontWeight: 700,
                color: '#1c1917',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={form.adminPinEnabled}
                onChange={(e) => setForm({ ...form, adminPinEnabled: e.target.checked })}
              />
              <Lock className="w-4 h-4 text-indigo-700" />
              <span>Enable Admin PIN Lock on /admin</span>
            </label>

            {form.adminPinEnabled && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#57534e' }}>PIN:</span>
                <input
                  type="text"
                  maxLength={8}
                  value={form.adminPin}
                  onChange={(e) => setForm({ ...form, adminPin: e.target.value })}
                  className="admin-field-input"
                  style={{ width: 110, fontFamily: 'monospace', fontWeight: 800 }}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="submit" className="admin-btn-primary">
              <Check className="w-4 h-4" />
              <span>{savedNotice ? 'Settings Saved ✓' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Data Backup & Reset */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Backup & Data Utilities</h3>
            <p>Export orders/catalog JSON backup or clear all stored admin data</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" onClick={handleExportJson} className="admin-btn-secondary">
            <Download className="w-4 h-4" />
            <span>Export Orders & Catalog (.JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playPop(420);
              setShowConfirmClearAll(true);
            }}
            className="admin-btn-secondary"
            style={{ color: '#be123c', borderColor: '#fecaca', background: '#fff1f2' }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear All Admin Data</span>
          </button>
        </div>
      </div>

      {/* Confirm Clear All Data Modal */}
      <ConfirmDeleteModal
        isOpen={showConfirmClearAll}
        title="Clear All Admin Data?"
        description="Are you sure you want to delete all products, orders, and customers from Firebase and reset store settings?"
        confirmLabel="Confirm Delete All"
        isDeleting={isClearingAll}
        onCancel={() => setShowConfirmClearAll(false)}
        onConfirm={async () => {
          setIsClearingAll(true);
          try {
            await onResetAllData();
            sounds.playPop(400);
            setShowConfirmClearAll(false);
          } finally {
            setIsClearingAll(false);
          }
        }}
      />
    </div>
  );
};
