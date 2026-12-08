'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, Layers } from 'lucide-react';
import { CATEGORIES } from '@/lib/products-data';
import { AdminProductRecord } from '@/admin/admin-store';

interface AdminCategoriesTabProps {
  products: AdminProductRecord[];
  onFilterCategoryInProducts: (categoryId: string) => void;
}

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  products,
  onFilterCategoryInProducts,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Storefront Categories ({CATEGORIES.length})</h3>
            <p>All 13 boutique categories including Acrylic Wall Clocks & Photo Frames</p>
          </div>
          <Link href="/collections" className="admin-link-btn">
            <span>View Collections Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 14,
            marginTop: 6,
          }}
        >
          {CATEGORIES.map((cat) => {
            const catProducts = products.filter((p) => p.category === cat.id);
            const inStockCount = catProducts.filter((p) => p.inStock).length;
            return (
              <div
                key={cat.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 14,
                  borderRadius: 14,
                  background: '#faf8f5',
                  border: '1px solid rgba(180, 140, 54, 0.25)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img
                    src={cat.image}
                    alt={cat.name}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 12,
                      objectFit: cat.id === 'wall-clocks' ? 'contain' : 'cover',
                      background: '#ffffff',
                      border: '1px solid rgba(180, 140, 54, 0.3)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917' }}>
                      {cat.name}
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: '#92400e',
                        background: '#fef3c7',
                        padding: '2px 8px',
                        borderRadius: 999,
                        marginTop: 4,
                      }}
                    >
                      <Layers className="w-3 h-3" />
                      <span>{cat.badge}</span>
                    </div>
                  </div>
                </div>

                <p
                  style={{
                    fontSize: 12,
                    color: '#57534e',
                    margin: 0,
                    lineHeight: 1.45,
                  }}
                >
                  {cat.description}
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 'auto',
                    paddingTop: 8,
                    borderTop: '1px dashed rgba(180, 140, 54, 0.25)',
                  }}
                >
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#44403c' }}>
                    {catProducts.length} products ({inStockCount} active)
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => onFilterCategoryInProducts(cat.id)}
                      className="admin-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: 11 }}
                    >
                      Manage Items
                    </button>
                    <Link
                      href={`/shop?category=${cat.id}`}
                      className="admin-icon-btn"
                      title="Open category on Store"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-amber-700" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
