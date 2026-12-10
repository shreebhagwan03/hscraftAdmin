import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  AdminCustomer,
  AdminOrder,
  AdminOrderStatus,
  AdminProductRecord,
  AdminStoreSettings,
  INITIAL_ADMIN_SETTINGS,
} from '@/admin/admin-store';

export const WEBSITE_ROOT_COLLECTION = 'website';
export const WEBSITE_DOC_ID = 'hscraft.in';

export const COLLECTIONS = {
  products: 'products',
  orders: 'orders',
  customers: 'customers',
  settings: 'settings',
} as const;

const SETTINGS_DOC_ID = 'store';

function siteDocRef() {
  return doc(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID);
}

function categoriesRootCollectionRef() {
  return collection(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.products);
}

function categoryDocRef(categoryId: string) {
  return doc(
    db,
    WEBSITE_ROOT_COLLECTION,
    WEBSITE_DOC_ID,
    COLLECTIONS.products,
    safeDocId(categoryId || 'general')
  );
}

function categoryProductsCollectionRef(categoryId: string) {
  return collection(
    db,
    WEBSITE_ROOT_COLLECTION,
    WEBSITE_DOC_ID,
    COLLECTIONS.products,
    safeDocId(categoryId || 'general'),
    COLLECTIONS.products
  );
}

function productDocRef(categoryId: string, productTitle: string, fallbackId?: string) {
  return doc(
    db,
    WEBSITE_ROOT_COLLECTION,
    WEBSITE_DOC_ID,
    COLLECTIONS.products,
    safeDocId(categoryId || 'general'),
    COLLECTIONS.products,
    safeProductDocId(productTitle, fallbackId)
  );
}

function ordersCollectionRef() {
  return collection(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.orders);
}

function orderDocRef(id: string) {
  return doc(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.orders, safeDocId(id));
}

function customersCollectionRef() {
  return collection(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.customers);
}

function customerDocRef(id: string) {
  return doc(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.customers, safeDocId(id));
}

function settingsDocRef() {
  return doc(db, WEBSITE_ROOT_COLLECTION, WEBSITE_DOC_ID, COLLECTIONS.settings, SETTINGS_DOC_ID);
}

function safeDocId(id: string): string {
  const cleaned = String(id || '')
    .trim()
    .replace(/\//g, '-')
    .replace(/^\.+$/, 'item')
    .slice(0, 120);
  return cleaned || `doc-${Date.now()}`;
}

export function safeProductDocId(title: string, fallbackId?: string): string {
  const cleaned = String(title || fallbackId || '')
    .trim()
    .replace(/\//g, '-')
    .replace(/^\.+$/, 'product')
    .slice(0, 120);
  return cleaned || `product-${Date.now()}`;
}

async function ensureWebsiteRootDoc() {
  await setDoc(
    siteDocRef(),
    {
      domain: WEBSITE_DOC_ID,
      name: 'HSCRAFT',
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

function sanitizeBrandText(value: unknown, replacement = 'HSCraft'): string {
  return String(value ?? '')
    .replace(/\bOMGS\b/gi, replacement)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeProductId(value: unknown): string {
  return String(value ?? '')
    .replace(/^OMGS-/i, 'HSC-')
    .replace(/OMGS/gi, 'HSC')
    .trim();
}

function sanitizeExternalUrl(value: unknown): string {
  const s = String(value ?? '').trim();
  return /omgs/i.test(s) ? '' : s;
}

function cleanProduct(p: AdminProductRecord) {
  const catId = safeDocId(p.category || 'general');
  const title = sanitizeBrandText(p.title || '');
  const id = sanitizeProductId(p.id || safeProductDocId(title));
  const price = Number(p.price) || 0;
  const originalPrice = Number(p.originalPrice) || price;
  return {
    id,
    docId: safeProductDocId(title, id),
    title,
    category: catId,
    categoryName: sanitizeBrandText(p.categoryName || catId),
    price,
    originalPrice,
    image: p.image || '',
    badge: sanitizeBrandText(p.badge || ''),
    rating: Number(p.rating) || 5.0,
    reviews: Number(p.reviews) || 0,
    specs: sanitizeBrandText(p.specs || ''),
    description: sanitizeBrandText(p.description || ''),
    inStock: p.inStock !== false,
    stockQty: Number(p.stockQty) || 0,
    featured: Boolean(p.featured),
    visibleOnSite: p.visibleOnSite !== false,
    subcategory: sanitizeBrandText(p.subcategory || ''),
    productUrl: sanitizeExternalUrl(p.productUrl || ''),
    sourcePage: sanitizeExternalUrl(p.sourcePage || ''),
    notes: sanitizeBrandText(p.notes || ''),
    updatedAt: Date.now(),
  };
}

function mapDocToProduct(
  docId: string,
  categoryId: string,
  data: Record<string, unknown>
): AdminProductRecord {
  return {
    id: sanitizeProductId(data.id || docId),
    title: sanitizeBrandText(data.title || docId),
    category: String(data.category || categoryId || 'general'),
    categoryName: sanitizeBrandText(data.categoryName || data.category || categoryId || 'General'),
    price: Number(data.price) || 0,
    originalPrice: Number(data.originalPrice) || Number(data.price) || 0,
    image: String(data.image || ''),
    badge: sanitizeBrandText(data.badge || ''),
    rating: Number(data.rating) || 5.0,
    reviews: Number(data.reviews) || 0,
    specs: sanitizeBrandText(data.specs || ''),
    description: sanitizeBrandText(data.description || ''),
    inStock: data.inStock !== false,
    stockQty: Number(data.stockQty) || 0,
    featured: Boolean(data.featured),
    visibleOnSite: data.visibleOnSite !== false,
    subcategory: data.subcategory ? sanitizeBrandText(data.subcategory) : '',
    productUrl: sanitizeExternalUrl(data.productUrl),
    sourcePage: sanitizeExternalUrl(data.sourcePage),
    notes: data.notes ? sanitizeBrandText(data.notes) : '',
  };
}

export function subscribeAdminProducts(
  onData: (products: AdminProductRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const categoryUnsubs = new Map<string, Unsubscribe>();
  const productsByCategory = new Map<string, AdminProductRecord[]>();
  const loadedCategories = new Set<string>();
  let expectedCategoryIds = new Set<string>();

  const emitIfReady = () => {
    // Wait until every discovered category has fired its initial snapshot
    const allLoaded = Array.from(expectedCategoryIds).every((id) =>
      loadedCategories.has(id)
    );
    if (!allLoaded) return;
    const combined: AdminProductRecord[] = [];
    productsByCategory.forEach((list) => {
      combined.push(...list);
    });
    onData(combined);
  };

  const unsubCategories = onSnapshot(
    categoriesRootCollectionRef(),
    (catSnapshot) => {
      const activeCategoryIds = new Set(catSnapshot.docs.map((d) => d.id));
      expectedCategoryIds = activeCategoryIds;

      categoryUnsubs.forEach((unsub, catId) => {
        if (!activeCategoryIds.has(catId)) {
          unsub();
          categoryUnsubs.delete(catId);
          productsByCategory.delete(catId);
          loadedCategories.delete(catId);
        }
      });

      if (catSnapshot.docs.length === 0) {
        onData([]);
        return;
      }

      catSnapshot.docs.forEach((catDoc) => {
        const catId = catDoc.id;
        if (!categoryUnsubs.has(catId)) {
          const unsubItems = onSnapshot(
            categoryProductsCollectionRef(catId),
            (prodSnapshot) => {
              const items = prodSnapshot.docs.map((d) =>
                mapDocToProduct(d.id, catId, d.data() as Record<string, unknown>)
              );
              productsByCategory.set(catId, items);
              loadedCategories.add(catId);
              emitIfReady();
            },
            (error) => {
              if (onError) onError(error);
            }
          );
          categoryUnsubs.set(catId, unsubItems);
        }
      });

      emitIfReady();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  return () => {
    unsubCategories();
    categoryUnsubs.forEach((unsub) => unsub());
    categoryUnsubs.clear();
  };
}

export async function saveProductToFirestore(
  product: AdminProductRecord,
  previous?: AdminProductRecord
): Promise<void> {
  const payload = cleanProduct(product);
  const batch = writeBatch(db);

  batch.set(
    siteDocRef(),
    { domain: WEBSITE_DOC_ID, name: 'HSCRAFT', updatedAt: Date.now() },
    { merge: true }
  );

  batch.set(
    categoryDocRef(payload.category),
    {
      id: payload.category,
      name: payload.categoryName,
      slug: payload.category,
      updatedAt: Date.now(),
    },
    { merge: true }
  );

  if (previous) {
    const prevCat = safeDocId(previous.category || 'general');
    const prevDocId = safeProductDocId(previous.title, previous.id);
    if (prevCat !== payload.category || prevDocId !== payload.docId) {
      batch.delete(productDocRef(prevCat, previous.title, previous.id));
    }
  }

  batch.set(productDocRef(payload.category, payload.title, payload.id), payload, {
    merge: true,
  });

  await batch.commit();

  // Clean up old category doc if product moved and left it empty
  if (previous) {
    const prevCat = safeDocId(previous.category || 'general');
    if (prevCat !== payload.category) {
      const remaining = await getDocs(categoryProductsCollectionRef(prevCat));
      if (remaining.empty) {
        await deleteDoc(categoryDocRef(prevCat));
      }
    }
  }
}

export async function deleteProductFromFirestore(product: AdminProductRecord): Promise<void> {
  const catId = safeDocId(product.category || 'general');
  await deleteDoc(productDocRef(catId, product.title, product.id));

  const remaining = await getDocs(categoryProductsCollectionRef(catId));
  if (remaining.empty) {
    await deleteDoc(categoryDocRef(catId));
  }
}

export async function deleteProductsBatchFromFirestore(
  products: AdminProductRecord[]
): Promise<void> {
  const touchedCategories = new Set<string>();

  for (let i = 0; i < products.length; i += 400) {
    const batch = writeBatch(db);
    products.slice(i, i + 400).forEach((p) => {
      const catId = safeDocId(p.category || 'general');
      touchedCategories.add(catId);
      batch.delete(productDocRef(catId, p.title, p.id));
    });
    await batch.commit();
  }

  for (const catId of Array.from(touchedCategories)) {
    const remaining = await getDocs(categoryProductsCollectionRef(catId));
    if (remaining.empty) {
      await deleteDoc(categoryDocRef(catId));
    }
  }
}

export async function bulkImportProductsToFirestore(
  products: AdminProductRecord[],
  mode: 'merge' | 'replace'
): Promise<void> {
  await ensureWebsiteRootDoc();

  if (mode === 'replace') {
    await clearAllProductsFromFirestore();
  }

  const categoryMap = new Map<string, { name: string; items: Map<string, AdminProductRecord> }>();
  products.forEach((p) => {
    const catId = safeDocId(p.category || 'general');
    const docId = safeProductDocId(p.title, p.id);
    if (!categoryMap.has(catId)) {
      categoryMap.set(catId, { name: p.categoryName || catId, items: new Map() });
    }
    categoryMap.get(catId)!.items.set(docId, { ...p, category: catId });
  });

  const operations: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];
  categoryMap.forEach((entry, catId) => {
    operations.push({
      ref: categoryDocRef(catId),
      data: {
        id: catId,
        name: entry.name,
        slug: catId,
        updatedAt: Date.now(),
      },
    });
    entry.items.forEach((prod, docId) => {
      operations.push({
        ref: doc(
          db,
          WEBSITE_ROOT_COLLECTION,
          WEBSITE_DOC_ID,
          COLLECTIONS.products,
          catId,
          COLLECTIONS.products,
          docId
        ),
        data: cleanProduct(prod),
      });
    });
  });

  for (let i = 0; i < operations.length; i += 400) {
    const batch = writeBatch(db);
    operations.slice(i, i + 400).forEach((op) => {
      batch.set(op.ref, op.data, { merge: true });
    });
    await batch.commit();
  }
}

export async function clearAllProductsFromFirestore(): Promise<void> {
  const catSnap = await getDocs(categoriesRootCollectionRef());
  for (const catDoc of catSnap.docs) {
    const prodSnap = await getDocs(categoryProductsCollectionRef(catDoc.id));
    const prodIds = prodSnap.docs.map((d) => d.id);
    for (let i = 0; i < prodIds.length; i += 400) {
      const batch = writeBatch(db);
      prodIds.slice(i, i + 400).forEach((docId) => {
        batch.delete(
          doc(
            db,
            WEBSITE_ROOT_COLLECTION,
            WEBSITE_DOC_ID,
            COLLECTIONS.products,
            catDoc.id,
            COLLECTIONS.products,
            docId
          )
        );
      });
      await batch.commit();
    }
    await deleteDoc(categoryDocRef(catDoc.id));
  }
}

export function subscribeAdminOrders(
  onData: (orders: AdminOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    ordersCollectionRef(),
    (snapshot) => {
      const items: AdminOrder[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          orderId: String(data.orderId || d.id),
          customerName: String(data.customerName || 'Customer'),
          customerPhone: String(data.customerPhone || ''),
          customerCity: String(data.customerCity || ''),
          createdAt: String(data.createdAt || ''),
          status: (data.status as AdminOrderStatus) || 'Pending',
          items: Array.isArray(data.items) ? data.items : [],
          subtotal: Number(data.subtotal) || 0,
          coinsRedeemed: Number(data.coinsRedeemed) || 0,
          totalPaid: Number(data.totalPaid) || 0,
          paymentMethod: data.paymentMethod || 'UPI / Cards',
          notes: data.notes ? String(data.notes) : undefined,
        };
      });
      items.sort((a, b) => b.orderId.localeCompare(a.orderId));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: AdminOrderStatus
): Promise<void> {
  await updateDoc(orderDocRef(orderId), { status });
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  await deleteDoc(orderDocRef(orderId));
}

export function subscribeAdminCustomers(
  onData: (customers: AdminCustomer[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    customersCollectionRef(),
    (snapshot) => {
      const items: AdminCustomer[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          name: String(data.name || ''),
          contact: String(data.contact || ''),
          city: String(data.city || ''),
          ordersCount: Number(data.ordersCount) || 0,
          totalSpent: Number(data.totalSpent) || 0,
          coinsBalance: Number(data.coinsBalance) || 0,
          tier: data.tier || 'Atelier Member',
          joinedAt: String(data.joinedAt || ''),
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function updateCustomerCoinsInFirestore(
  customerId: string,
  coinsBalance: number
): Promise<void> {
  await ensureWebsiteRootDoc();
  await setDoc(customerDocRef(customerId), { coinsBalance }, { merge: true });
}

export function subscribeAdminSettings(
  onData: (settings: AdminStoreSettings) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    settingsDocRef(),
    (snap) => {
      if (snap.exists()) {
        onData({ ...INITIAL_ADMIN_SETTINGS, ...(snap.data() as Partial<AdminStoreSettings>) });
      }
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveSettingsToFirestore(settings: AdminStoreSettings): Promise<void> {
  await ensureWebsiteRootDoc();
  await setDoc(
    settingsDocRef(),
    { ...settings, updatedAt: Date.now() },
    { merge: true }
  );
}

export async function clearAllAdminFirestoreData(): Promise<void> {
  await clearAllProductsFromFirestore();

  const ordersSnap = await getDocs(ordersCollectionRef());
  const orderIds = ordersSnap.docs.map((d) => d.id);
  for (let i = 0; i < orderIds.length; i += 400) {
    const batch = writeBatch(db);
    orderIds.slice(i, i + 400).forEach((id) => batch.delete(orderDocRef(id)));
    await batch.commit();
  }

  const custSnap = await getDocs(customersCollectionRef());
  const custIds = custSnap.docs.map((d) => d.id);
  for (let i = 0; i < custIds.length; i += 400) {
    const batch = writeBatch(db);
    custIds.slice(i, i + 400).forEach((id) => batch.delete(customerDocRef(id)));
    await batch.commit();
  }

  await saveSettingsToFirestore(INITIAL_ADMIN_SETTINGS);
}
