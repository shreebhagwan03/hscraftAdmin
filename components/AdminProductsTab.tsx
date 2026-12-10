'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  ExternalLink,
  Eye,
  EyeOff,
  Check,
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  Package,
} from 'lucide-react';
import { AdminProductRecord } from '@/admin/admin-store';
import { CATEGORIES } from '@/lib/products-data';
import { compressImageToDataUrl } from '@/lib/photo-utils';
import {
  downloadProductExcelTemplate,
  ExcelFileParseReport,
  parseExcelFiles,
} from '@/lib/excel-import';
import { sounds } from '@/lib/audio';
import { ConfirmDeleteModal } from '@/admin/components/ConfirmDeleteModal';

interface AdminProductsTabProps {
  products: AdminProductRecord[];
  onSaveProduct: (prod: AdminProductRecord) => Promise<void> | void;
  onDeleteProduct: (id: string) => Promise<void> | void;
  onDeleteSelectedProducts: (ids: string[]) => Promise<void> | void;
  onImportProducts: (imported: AdminProductRecord[], mode: 'merge' | 'replace') => Promise<void> | void;
  onClearAllProducts: () => Promise<void> | void;
}

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  onSaveProduct,
  onDeleteProduct,
  onDeleteSelectedProducts,
  onImportProducts,
  onClearAllProducts,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const [editingProd, setEditingProd] = useState<AdminProductRecord | null>(null);
  const [isNewModal, setIsNewModal] = useState(false);
  const [isSavingProd, setIsSavingProd] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<
    | { mode: 'single'; product: AdminProductRecord }
    | { mode: 'selected'; ids: string[] }
    | { mode: 'clear-all' }
    | null
  >(null);
  const [isDeletingProd, setIsDeletingProd] = useState(false);
  const [inspectProd, setInspectProd] = useState<AdminProductRecord | null>(null);

  // Multi-Excel import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isImportingBatch, setIsImportingBatch] = useState(false);
  const [fileReports, setFileReports] = useState<ExcelFileParseReport[]>([]);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const allCategories = useMemo(() => {
    const map = new Map<string, string>();
    CATEGORIES.forEach((c) => map.set(c.id, c.name));
    products.forEach((p) => {
      if (p.category && !map.has(p.category)) {
        map.set(p.category, p.categoryName || p.category);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [products, catFilter, search]);

  const parsedProducts = useMemo(
    () => fileReports.flatMap((r) => r.products),
    [fileReports]
  );

  const totalErrors = useMemo(
    () => fileReports.reduce((sum, r) => sum + r.errors.length, 0),
    [fileReports]
  );

  const openAddModal = () => {
    const defaultCat = CATEGORIES[0];
    setSaveError(null);
    setIsNewModal(true);
    setEditingProd({
      id: `prod-${Date.now().toString(36)}`,
      title: '',
      category: defaultCat?.id || 'general',
      categoryName: defaultCat?.name || 'General',
      price: 0,
      originalPrice: 0,
      image: '',
      badge: '',
      rating: 5.0,
      reviews: 0,
      specs: '',
      description: '',
      inStock: true,
      stockQty: 10,
      featured: false,
      visibleOnSite: true,
    });
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingProd) {
      setIsUploadingImage(true);
      setSaveError(null);
      try {
        const dataUrl = await compressImageToDataUrl(file, 640, 0.78);
        setEditingProd((prev) => (prev ? { ...prev, image: dataUrl } : prev));
        sounds.playPop(540);
      } catch {
        setSaveError('Image upload failed. Please try a smaller image or paste a URL.');
      } finally {
        setIsUploadingImage(false);
      }
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd || !editingProd.title.trim() || isSavingProd || isUploadingImage) return;
    const catObj = allCategories.find((c) => c.id === editingProd.category);
    const cleanedTitle = editingProd.title.trim();
    const finalProd: AdminProductRecord = {
      ...editingProd,
      title: cleanedTitle,
      categoryName: catObj?.name || editingProd.categoryName,
      price: Number(editingProd.price) || 0,
      originalPrice: Number(editingProd.originalPrice) || Number(editingProd.price) || 0,
      stockQty: Number(editingProd.stockQty) || 0,
      rating: Math.min(5, Math.max(0, Number(editingProd.rating) || 5)),
      reviews: Math.max(0, Number(editingProd.reviews) || 0),
    };

    setIsSavingProd(true);
    setSaveError(null);
    try {
      await onSaveProduct(finalProd);
      sounds.playChime();
      setEditingProd(null);
      setIsNewModal(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save product to Firebase.');
    } finally {
      setIsSavingProd(false);
    }
  };

  const handleExcelFilesAdded = async (filesList: FileList | File[]) => {
    const files = Array.from(filesList).filter((f) =>
      /\.(xlsx|xls|csv)$/i.test(f.name)
    );
    if (files.length === 0) return;

    setIsParsing(true);
    try {
      const reports = await parseExcelFiles(files);
      setFileReports((prev) => [...prev, ...reports]);
      sounds.playPop(520);
    } finally {
      setIsParsing(false);
      if (excelInputRef.current) {
        excelInputRef.current.value = '';
      }
    }
  };

  const handleRemoveFileReport = (idx: number) => {
    setFileReports((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmExcelImport = async () => {
    if (parsedProducts.length === 0 || isImportingBatch) return;
    setIsImportingBatch(true);
    try {
      await onImportProducts(parsedProducts, importMode);
      sounds.playChime();
      setFileReports([]);
      setShowImportModal(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to import products to Firebase.');
    } finally {
      setIsImportingBatch(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void handleExcelFilesAdded(e.dataTransfer.files);
    }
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
              {allCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({products.filter((p) => p.category === c.id).length})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {selectedIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop(420);
                    setConfirmDeleteTarget({
                      mode: 'selected',
                      ids: Array.from(selectedIds),
                    });
                  }}
                  className="admin-btn-secondary"
                  style={{
                    color: '#ffffff',
                    borderColor: '#e11d48',
                    background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Selected ({selectedIds.size})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="admin-btn-secondary"
                >
                  <span>Unselect</span>
                </button>
              </>
            )}

            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  sounds.playPop(420);
                  setConfirmDeleteTarget({ mode: 'clear-all' });
                }}
                className="admin-btn-secondary"
                style={{ color: '#be123c', borderColor: '#fecaca', background: '#fff1f2' }}
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear All</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sounds.playPop(500);
                setShowImportModal(true);
              }}
              className="admin-btn-secondary"
              style={{
                borderColor: '#c7d2fe',
                background: '#eef2ff',
                color: '#4338ca',
              }}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Upload Excel Files (Multiple)</span>
            </button>

            <button type="button" onClick={openAddModal} className="admin-btn-primary">
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="admin-panel-card">
        <div className="admin-card-header">
          <div>
            <h3>Product Catalog ({filtered.length} shown)</h3>
            <p>Upload multiple Excel sheets (.xlsx, .xls, .csv) or add products manually</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    aria-label="Select all visible products"
                    checked={
                      filtered.slice(0, visibleLimit).length > 0 &&
                      filtered
                        .slice(0, visibleLimit)
                        .every((p) => selectedIds.has(p.id))
                    }
                    onChange={(e) => {
                      const visibleRows = filtered.slice(0, visibleLimit);
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) {
                          visibleRows.forEach((r) => next.add(r.id));
                        } else {
                          visibleRows.forEach((r) => next.delete(r.id));
                        }
                        return next;
                      });
                    }}
                  />
                </th>
                <th>Product</th>
                <th>Category</th>
                <th>Price / MRP</th>
                <th>Stock</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 44, color: '#78716c' }}>
                    {products.length === 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 12,
                            background: '#eef2ff',
                            color: '#4f46e5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: '#1c1917' }}>
                            No products in catalog yet
                          </div>
                          <div style={{ fontSize: 12.5, color: '#78716c', marginTop: 4 }}>
                            Upload one or multiple Excel files (.xlsx, .xls, .csv) at once to populate your catalog.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                          <button
                            type="button"
                            onClick={() => setShowImportModal(true)}
                            className="admin-btn-primary"
                          >
                            <FileSpreadsheet className="w-4 h-4" />
                            <span>Upload Multiple Excel Files</span>
                          </button>
                          <button
                            type="button"
                            onClick={openAddModal}
                            className="admin-btn-secondary"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add Single Product</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      'No products match your search or category filter.'
                    )}
                  </td>
                </tr>
              ) : (
                filtered.slice(0, visibleLimit).map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => {
                      sounds.playPop(500);
                      setInspectProd(p);
                    }}
                    style={{
                      cursor: 'pointer',
                      opacity: p.visibleOnSite === false ? 0.65 : 1,
                      background: selectedIds.has(p.id) ? '#eef2ff' : undefined,
                    }}
                    title="Click row to view full product details"
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.title}`}
                        checked={selectedIds.has(p.id)}
                        onChange={(e) => {
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(p.id);
                            else next.delete(p.id);
                            return next;
                          });
                        }}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.title}
                            referrerPolicy="no-referrer"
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
                        ) : (
                          <div
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 8,
                              background: '#faf8f5',
                              border: '1px solid #e7e5e4',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#a8a29e',
                              flexShrink: 0,
                            }}
                          >
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700, color: '#1c1917', maxWidth: 280, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span>{p.title}</span>
                            {p.visibleOnSite === false && (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '1px 6px',
                                  borderRadius: 999,
                                  background: '#f1f5f9',
                                  color: '#64748b',
                                  border: '1px solid #cbd5e1',
                                }}
                              >
                                Hidden
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#78716c', fontFamily: 'monospace' }}>
                            {p.id}
                            {p.badge ? ` • ${p.badge}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="admin-cat-chip">{p.categoryName}</span>
                    </td>

                    <td>
                      <span style={{ fontWeight: 800, color: '#4338ca' }}>
                        ₹{p.price.toLocaleString('en-IN')}
                      </span>
                      {p.originalPrice > p.price && (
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
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveProduct({
                            ...p,
                            inStock: !p.inStock,
                          });
                        }}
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
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(500);
                            const nextVisible = p.visibleOnSite === false;
                            void onSaveProduct({
                              ...p,
                              visibleOnSite: nextVisible,
                            });
                          }}
                          className="admin-icon-btn"
                          style={{
                            background: p.visibleOnSite === false ? '#f1f5f9' : '#ecfdf5',
                            borderColor: p.visibleOnSite === false ? '#cbd5e1' : '#a7f3d0',
                          }}
                          title={
                            p.visibleOnSite === false
                              ? 'Hidden on website — click to show'
                              : 'Visible on website — click to hide'
                          }
                        >
                          {p.visibleOnSite === false ? (
                            <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSaveError(null);
                            setIsNewModal(false);
                            setEditingProd({ ...p });
                          }}
                          className="admin-icon-btn"
                          title="Edit Product"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-700" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(420);
                            setConfirmDeleteTarget({ mode: 'single', product: p });
                          }}
                          className="admin-icon-btn danger"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {filtered.length > visibleLimit && (
            <div style={{ padding: 14, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 60)}
                className="admin-btn-secondary"
              >
                Show More ({filtered.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Multi-Excel Bulk Import Modal */}
      {showImportModal && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setShowImportModal(false)}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 780 }}
          >
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  Bulk Upload Multiple Excel Files
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#78716c' }}>
                  Select or drag &amp; drop multiple .xlsx, .xls, or .csv files together. All sheets in every file are parsed automatically.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop(520);
                    downloadProductExcelTemplate();
                  }}
                  className="admin-btn-secondary"
                  style={{ fontSize: 11.5, padding: '6px 10px' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template (.xlsx)</span>
                </button>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => setShowImportModal(false)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
              {/* Multi-file Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => excelInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? '#6366f1' : '#c7d2fe'}`,
                  background: isDragging ? '#eef2ff' : '#f8fafc',
                  borderRadius: 14,
                  padding: '24px 18px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <input
                  ref={excelInputRef}
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleExcelFilesAdded(e.target.files);
                    }
                  }}
                />
                <FileSpreadsheet
                  className="w-5 h-5 text-indigo-600"
                  style={{ width: 32, height: 32, margin: '0 auto 8px', display: 'block' }}
                />
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917' }}>
                  {isParsing
                    ? 'Parsing Excel files...'
                    : 'Click to select multiple Excel files or drag & drop here'}
                </div>
                <div style={{ fontSize: 11.5, color: '#78716c', marginTop: 4 }}>
                  Supports .xlsx, .xls, .csv • You can select multiple files at once or add more batches
                </div>
              </div>

              {/* Queued File Reports */}
              {fileReports.length > 0 && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1c1917' }}>
                      Uploaded Files ({fileReports.length}) • {parsedProducts.length} Valid Product(s)
                      {totalErrors > 0 ? ` • ${totalErrors} Warning(s)` : ''}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <select
                        value={importMode}
                        onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                        className="admin-status-select"
                      >
                        <option value="merge">Merge / Update by ID</option>
                        <option value="replace">Replace Entire Catalog</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setFileReports([])}
                        className="admin-btn-secondary"
                        style={{ padding: '6px 10px', fontSize: 11.5 }}
                      >
                        Clear Queue
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 170, overflowY: 'auto' }}>
                    {fileReports.map((rep, idx) => (
                      <div
                        key={`${rep.fileName}-${idx}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: '#faf8f5',
                          border: '1px solid #e7e5e4',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1c1917', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {rep.fileName}
                            </span>
                            <span style={{ fontSize: 11, color: '#78716c' }}>
                              ({rep.sheetCount} sheet{rep.sheetCount === 1 ? '' : 's'})
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <span style={{ fontSize: 11, fontWeight: 800, color: '#15803d', background: '#dcfce7', padding: '2px 8px', borderRadius: 999 }}>
                              {rep.validCount} valid
                            </span>
                            {rep.skippedCount > 0 && (
                              <span style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c', background: '#fee2e2', padding: '2px 8px', borderRadius: 999 }}>
                                {rep.skippedCount} skipped
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveFileReport(idx)}
                              className="admin-icon-btn danger"
                              style={{ width: 24, height: 24 }}
                              title="Remove file"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {rep.errors.length > 0 && (
                          <div style={{ fontSize: 11, color: '#b91c1c', display: 'flex', alignItems: 'flex-start', gap: 6, marginTop: 2 }}>
                            <AlertCircle className="w-3.5 h-3.5" style={{ flexShrink: 0, marginTop: 1 }} />
                            <span>
                              {rep.errors.slice(0, 3).join(' • ')}
                              {rep.errors.length > 3 ? ` (+${rep.errors.length - 3} more)` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Preview Table */}
                  {parsedProducts.length > 0 && (
                    <div className="admin-table-wrap" style={{ maxHeight: 210, overflowY: 'auto', border: '1px solid #e7e5e4', borderRadius: 10 }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Image</th>
                            <th>ID / SKU</th>
                            <th>Title</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Stock</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parsedProducts.slice(0, 25).map((item, idx) => (
                            <tr key={`${item.id}-${idx}`}>
                              <td>
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    referrerPolicy="no-referrer"
                                    style={{
                                      width: 34,
                                      height: 34,
                                      borderRadius: 6,
                                      objectFit: 'cover',
                                      border: '1px solid #e2e8f0',
                                      background: '#fff',
                                    }}
                                  />
                                ) : (
                                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>No img</span>
                                )}
                              </td>
                              <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.id}</td>
                              <td style={{ fontWeight: 700 }}>{item.title}</td>
                              <td>
                                <span className="admin-cat-chip">{item.categoryName}</span>
                              </td>
                              <td style={{ fontWeight: 800, color: '#4338ca' }}>
                                ₹{item.price.toLocaleString('en-IN')}
                              </td>
                              <td>{item.stockQty}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {parsedProducts.length > 25 && (
                        <div style={{ padding: 8, textAlign: 'center', fontSize: 11.5, color: '#78716c' }}>
                          Showing preview of first 25 of {parsedProducts.length} parsed products.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="admin-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={parsedProducts.length === 0 || isParsing || isImportingBatch}
                  onClick={handleConfirmExcelImport}
                  className="admin-btn-primary"
                  style={{
                    opacity: parsedProducts.length === 0 || isParsing || isImportingBatch ? 0.5 : 1,
                    cursor: parsedProducts.length === 0 || isParsing || isImportingBatch ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isImportingBatch
                      ? 'Saving to Firebase...'
                      : `Import ${parsedProducts.length} Product${parsedProducts.length === 1 ? '' : 's'}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
              {saveError && (
                <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fff1f2', border: '1px solid #fecdd3', color: '#be123c', fontSize: 12, fontWeight: 700 }}>
                  {saveError}
                </div>
              )}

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
                    {allCategories.map((c) => (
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
                    min={0}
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
                    min={0}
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label className="admin-field-label">Product ID / SKU</label>
                  <input
                    type="text"
                    value={editingProd.id}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, id: e.target.value })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Rating (0 - 5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={5}
                    value={editingProd.rating}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, rating: Number(e.target.value) || 0 })
                    }
                    className="admin-field-input"
                  />
                </div>
                <div>
                  <label className="admin-field-label">Reviews Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProd.reviews}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, reviews: Number(e.target.value) || 0 })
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
                  <label className="admin-field-label">
                    Product Image {isUploadingImage ? '(Compressing...)' : '(URL or Upload)'}
                  </label>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {editingProd.image && (
                      <img
                        src={editingProd.image}
                        alt="Preview"
                        style={{ width: 34, height: 34, borderRadius: 6, objectFit: 'cover', border: '1px solid #e2e8f0', flexShrink: 0 }}
                      />
                    )}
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

              <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editingProd.inStock}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, inStock: e.target.checked })
                    }
                  />
                  <span>In Stock</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProd.featured)}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, featured: e.target.checked })
                    }
                  />
                  <span>Featured Product</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editingProd.visibleOnSite !== false}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, visibleOnSite: e.target.checked })
                    }
                  />
                  <span>Show on Website</span>
                </label>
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
                <button
                  type="submit"
                  disabled={isSavingProd || isUploadingImage}
                  className="admin-btn-primary"
                  style={{ opacity: isSavingProd || isUploadingImage ? 0.6 : 1 }}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isSavingProd
                      ? 'Saving to Firebase...'
                      : isNewModal
                        ? 'Create Product'
                        : 'Save Changes'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Product / Clear All Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(confirmDeleteTarget)}
        title={
          confirmDeleteTarget?.mode === 'clear-all'
            ? 'Delete All Products?'
            : confirmDeleteTarget?.mode === 'selected'
              ? `Delete ${confirmDeleteTarget.ids.length} Selected Product(s)?`
              : 'Delete Product?'
        }
        description={
          confirmDeleteTarget?.mode === 'clear-all'
            ? `Are you sure you want to delete all ${products.length} product(s) from Firebase? This action cannot be undone.`
            : confirmDeleteTarget?.mode === 'selected'
              ? `Are you sure you want to delete ${confirmDeleteTarget.ids.length} selected product(s) from Firebase?`
              : confirmDeleteTarget?.mode === 'single'
                ? `Are you sure you want to delete "${confirmDeleteTarget.product.title}" from Firebase?`
                : ''
        }
        confirmLabel={
          confirmDeleteTarget?.mode === 'clear-all'
            ? 'Confirm Delete All'
            : confirmDeleteTarget?.mode === 'selected'
              ? `Confirm Delete (${confirmDeleteTarget.ids.length})`
              : 'Confirm Delete'
        }
        isDeleting={isDeletingProd}
        onCancel={() => setConfirmDeleteTarget(null)}
        onConfirm={async () => {
          if (!confirmDeleteTarget) return;
          setIsDeletingProd(true);
          try {
            if (confirmDeleteTarget.mode === 'clear-all') {
              await onClearAllProducts();
              setSelectedIds(new Set());
            } else if (confirmDeleteTarget.mode === 'selected') {
              await onDeleteSelectedProducts(confirmDeleteTarget.ids);
              setSelectedIds(new Set());
            } else {
              await onDeleteProduct(confirmDeleteTarget.product.id);
              setSelectedIds((prev) => {
                const next = new Set(prev);
                next.delete(confirmDeleteTarget.product.id);
                return next;
              });
            }
            sounds.playPop(400);
            setConfirmDeleteTarget(null);
          } finally {
            setIsDeletingProd(false);
          }
        }}
      />

      {/* Full Product Details Modal (on row click) */}
      {inspectProd && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setInspectProd(null)}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 640 }}
          >
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {inspectProd.title}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b', fontFamily: 'monospace' }}>
                  ID: {inspectProd.id} • Category: {inspectProd.categoryName} ({inspectProd.category})
                </p>
              </div>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setInspectProd(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 14 }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {inspectProd.image ? (
                  <img
                    src={inspectProd.image}
                    alt={inspectProd.title}
                    referrerPolicy="no-referrer"
                    style={{
                      width: 140,
                      height: 140,
                      borderRadius: 12,
                      objectFit: inspectProd.category === 'wall-clocks' ? 'contain' : 'cover',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 140,
                      height: 140,
                      borderRadius: 12,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#94a3b8',
                      flexShrink: 0,
                    }}
                  >
                    <Package className="w-5 h-5" />
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        background: inspectProd.visibleOnSite === false ? '#f1f5f9' : '#ecfdf5',
                        color: inspectProd.visibleOnSite === false ? '#475569' : '#047857',
                        border: `1px solid ${inspectProd.visibleOnSite === false ? '#cbd5e1' : '#a7f3d0'}`,
                      }}
                    >
                      {inspectProd.visibleOnSite === false ? 'Hidden on Website' : 'Visible on Website'}
                    </span>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        background: inspectProd.inStock ? '#dcfce7' : '#fee2e2',
                        color: inspectProd.inStock ? '#15803d' : '#b91c1c',
                        border: `1px solid ${inspectProd.inStock ? '#86efac' : '#fca5a5'}`,
                      }}
                    >
                      {inspectProd.inStock ? `In Stock (${inspectProd.stockQty})` : 'Out of Stock'}
                    </span>
                    {inspectProd.badge && (
                      <span className="admin-pill-badge">{inspectProd.badge}</span>
                    )}
                    {inspectProd.featured && (
                      <span className="admin-pill-badge">Featured</span>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>Sale Price</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#4338ca' }}>
                        ₹{inspectProd.price.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>Original MRP</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#334155' }}>
                        ₹{inspectProd.originalPrice.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>Rating</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>
                        ★ {inspectProd.rating} ({inspectProd.reviews})
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
                  Specifications
                </div>
                <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600 }}>
                  {inspectProd.specs || 'No specifications added.'}
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
                  Description {inspectProd.notes ? ' / Notes' : ''}
                </div>
                <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
                  {inspectProd.description || inspectProd.notes || 'No description added.'}
                </div>
              </div>

              {(inspectProd.subcategory || inspectProd.productUrl || inspectProd.sourcePage || inspectProd.image) && (
                <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                    Metadata &amp; Links
                  </div>
                  {inspectProd.subcategory && (
                    <div><strong>Subcategory:</strong> {inspectProd.subcategory}</div>
                  )}
                  {inspectProd.image && (
                    <div style={{ wordBreak: 'break-all' }}>
                      <strong>Image URL:</strong>{' '}
                      <a href={inspectProd.image} target="_blank" rel="noreferrer" style={{ color: '#4338ca' }}>
                        {inspectProd.image}
                      </a>
                    </div>
                  )}
                  {inspectProd.productUrl && (
                    <div style={{ wordBreak: 'break-all' }}>
                      <strong>Product URL:</strong>{' '}
                      <a href={inspectProd.productUrl} target="_blank" rel="noreferrer" style={{ color: '#4338ca' }}>
                        {inspectProd.productUrl}
                      </a>
                    </div>
                  )}
                  {inspectProd.sourcePage && (
                    <div style={{ wordBreak: 'break-all' }}>
                      <strong>Source Page:</strong>{' '}
                      <a href={inspectProd.sourcePage} target="_blank" rel="noreferrer" style={{ color: '#4338ca' }}>
                        {inspectProd.sourcePage}
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextVisible = inspectProd.visibleOnSite === false;
                      const updated = { ...inspectProd, visibleOnSite: nextVisible };
                      await onSaveProduct(updated);
                      setInspectProd(updated);
                    }}
                    className="admin-btn-secondary"
                  >
                    {inspectProd.visibleOnSite === false ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Show on Website</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-stone-600" />
                        <span>Hide from Website</span>
                      </>
                    )}
                  </button>
                  <Link
                    href={`http://localhost:3000/product/${encodeURIComponent(inspectProd.id)}`}
                    target="_blank"
                    className="admin-link-btn"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open on Website</span>
                  </Link>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveError(null);
                      setIsNewModal(false);
                      setEditingProd({ ...inspectProd });
                      setInspectProd(null);
                    }}
                    className="admin-btn-primary"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Product</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectProd(null)}
                    className="admin-btn-secondary"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
