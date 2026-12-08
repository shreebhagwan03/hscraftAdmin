'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  ExternalLink,
  Check,
  Upload,
} from 'lucide-react';
import { AdminProductRecord } from '@/admin/admin-store';
import { CATEGORIES } from '@/lib/products-data';
import { compressImageToDataUrl } from '@/lib/photo-utils';
import { sounds } from '@/lib/audio';

interface AdminProductsTabProps {
  products: AdminProductRecord[];
  onSaveProduct: (prod: AdminProductRecord) => void;
  onDeleteProduct: (id: string) => void;
}

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  onSaveProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [editingProd, setEditingProd] = useState<AdminProductRecord | null>(null);
  const [isNewModal, setIsNewModal] = useState(false);

  const filtered = products.filter((p) => {
    if (catFilter !== 'all' && p.category !== catFilter) return false;
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q)
    );
  });

  const openAddModal = () => {
    const defaultCat = CATEGORIES[0];
    setIsNewModal(true);
    setEditingProd({
      id: `lumina-custom-${Date.now().toString().slice(-4)}`,
      title: '',
      category: defaultCat.id,
      categoryName: defaultCat.name,
      price: 1299,
      originalPrice: 1899,
      image: '/assets/products/royal-gold-frame.jpg',
      badge: 'New Release',
      rating: 5.0,
      reviews: 12,
      specs: '5mm Optical Acrylic • Precision UV Print • Gift Box Included',
      description: 'Handcrafted bespoke keepsake from Lumina 3D Atelier.',
      inStock: true,
      stockQty: 25,
      featured: true,
    });
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingProd) {
      const dataUrl = await compressImageToDataUrl(file, 720, 0.85);
      setEditingProd({ ...editingProd, image: dataUrl });
      sounds.playPop(540);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd || !editingProd.title.trim()) return;
    const catObj = CATEGORIES.find((c) => c.id === editingProd.category);
    onSaveProduct({
      ...editingProd,
      categoryName: catObj?.name || editingProd.categoryName,
    });
    sounds.playChime();
    setEditingProd(null);
    setIsNewModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Toolbar */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, flexWrap: 'wrap' }}>
            <div className="admin-search-box" style={{ minWidth: 230, flex: 1, maxWidth: 340 }}>
              <Search className="w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products by name, ID, category..."
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="admin-status-select"
              style={{ minWidth: 190 }}
            >
              <option value="all">All Categories ({products.length})</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({products.filter((p) => p.category === c.id).length})
                </option>
              ))}
            </select>
          </div>

          <button type="button" onClick={openAddModal} className="admin-btn-primary">
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Product Catalog ({filtered.length} shown)</h3>
            <p>Manage prices, stock, wall clocks, acrylic frames & gift items</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price / MRP</th>
                <th>Stock</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 60).map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={p.image}
                        alt={p.title}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 8,
                          objectFit: p.category === 'wall-clocks' ? 'contain' : 'cover',
                          background: '#ffffff',
                          border: '1px solid #e7e5e4',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, color: '#1c1917', maxWidth: 280 }}>
                          {p.title}
                        </div>
                        <div style={{ fontSize: 10.5, color: '#78716c', fontFamily: 'monospace' }}>
                          {p.id} • {p.badge}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span className="admin-cat-chip">{p.categoryName}</span>
                  </td>

                  <td>
                    <span style={{ fontWeight: 800, color: '#92400e' }}>
                      ₹{p.price.toLocaleString('en-IN')}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: '#a8a29e',
                        textDecoration: 'line-through',
                        marginLeft: 6,
                      }}
                    >
                      ₹{p.originalPrice.toLocaleString('en-IN')}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveProduct({
                          ...p,
                          inStock: !p.inStock,
                        })
                      }
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                        border: p.inStock ? '1px solid #86efac' : '1px solid #fca5a5',
                        background: p.inStock ? '#dcfce7' : '#fee2e2',
                        color: p.inStock ? '#15803d' : '#b91c1c',
                      }}
                    >
                      {p.inStock ? `In Stock (${p.stockQty})` : 'Out of Stock'}
                    </button>
                  </td>

                  <td style={{ fontWeight: 700, color: '#44403c' }}>
                    ★ {p.rating} ({p.reviews})
                  </td>

                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Link
                        href={`/product/${p.id}`}
                        className="admin-icon-btn"
                        title="Open Live PDP"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-stone-600" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewModal(false);
                          setEditingProd({ ...p });
                        }}
                        className="admin-icon-btn"
                        title="Edit Product"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playPop(400);
                          onDeleteProduct(p.id);
                        }}
                        className="admin-icon-btn danger"
                        title="Delete Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length > 60 && (
            <div style={{ padding: 12, textAlign: 'center', fontSize: 12, color: '#78716c' }}>
              Showing first 60 of {filtered.length} products. Use search or category filter to narrow down.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {editingProd && (
        <div
          className="admin-modal-backdrop"
          onClick={() => {
            setEditingProd(null);
            setIsNewModal(false);
          }}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 600 }}
          >
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                {isNewModal ? 'Add New Product' : `Edit Product: ${editingProd.id}`}
              </h3>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => {
                  setEditingProd(null);
                  setIsNewModal(false);
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-field-label">Product Title</label>
                  <input
                    required
                    type="text"
                    value={editingProd.title}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, title: e.target.value })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Category</label>
                  <select
                    value={editingProd.category}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, category: e.target.value })
                    }
                    className="admin-field-input"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-field-label">Sale Price (₹)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editingProd.price}
                    onChange={(e) =>
                      setEditingProd({
                        ...editingProd,
                        price: Number(e.target.value) || 0,
                      })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Original MRP (₹)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editingProd.originalPrice}
                    onChange={(e) =>
                      setEditingProd({
                        ...editingProd,
                        originalPrice: Number(e.target.value) || 0,
                      })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProd.stockQty}
                    onChange={(e) =>
                      setEditingProd({
                        ...editingProd,
                        stockQty: Number(e.target.value) || 0,
                      })
                    }
                    className="admin-field-input"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-field-label">Badge Label</label>
                  <input
                    type="text"
                    value={editingProd.badge}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, badge: e.target.value })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Product Image (URL or Upload)</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={editingProd.image}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, image: e.target.value })
                      }
                      className="admin-field-input"
                    />
                    <label className="admin-btn-secondary" style={{ cursor: 'pointer', flexShrink: 0 }}>
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleImageFile}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="admin-field-label">Specs</label>
                <input
                  type="text"
                  value={editingProd.specs}
                  onChange={(e) =>
                    setEditingProd({ ...editingProd, specs: e.target.value })
                  }
                  className="admin-field-input"
                />
              </div>

              <div>
                <label className="admin-field-label">Description</label>
                <textarea
                  rows={2}
                  value={editingProd.description}
                  onChange={(e) =>
                    setEditingProd({ ...editingProd, description: e.target.value })
                  }
                  className="admin-field-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProd(null);
                    setIsNewModal(false);
                  }}
                  className="admin-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn-primary">
                  <Check className="w-4 h-4" />
                  <span>{isNewModal ? 'Create Product' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
