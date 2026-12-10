import * as XLSX from 'xlsx';
import { AdminProductRecord } from '@/admin/admin-store';
import { CATEGORIES } from '@/lib/products-data';

export interface ExcelFileParseReport {
  fileName: string;
  sheetCount: number;
  validCount: number;
  skippedCount: number;
  errors: string[];
  products: AdminProductRecord[];
}

function normalizeHeader(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function buildNormalizedRow(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const norm = normalizeHeader(k);
    if (norm && !(norm in out)) {
      out[norm] = v;
    }
  }
  return out;
}

function pickField(row: Record<string, unknown>, aliases: string[]): string {
  for (const alias of aliases) {
    const val = row[alias];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

function parseNumber(val: string, fallback: number): number {
  if (!val) return fallback;
  const cleaned = val.replace(/[^0-9.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : fallback;
}

function parseBoolean(val: string, fallback: boolean): boolean {
  if (!val) return fallback;
  const lower = val.toLowerCase().trim();
  if (['true', 'yes', '1', 'y', 'instock', 'in stock', 'active', 'available'].includes(lower)) {
    return true;
  }
  if (['false', 'no', '0', 'n', 'outofstock', 'out of stock', 'inactive', 'unavailable'].includes(lower)) {
    return false;
  }
  return fallback;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CATEGORY_ALIAS_MAP: Record<string, string> = {
  'acrylic photo': 'acrylic-photos',
  'acrylic photos': 'acrylic-photos',
  'wall clock': 'wall-clocks',
  'wall clocks': 'wall-clocks',
  'keychain': 'keychains',
  'keychains': 'keychains',
  'name plate': 'nameplates',
  'name plates': 'nameplates',
  'nameplate': 'nameplates',
  'fridge magnet': 'fridge-magnets',
  'fridge magnets': 'fridge-magnets',
  'photo stand': 'photo-stands',
  'photo stands': 'photo-stands',
  'photo album / photobook': 'photobooks',
  'photo album': 'photobooks',
  'photobook': 'photobooks',
  'photobooks': 'photobooks',
  'canvas print': 'canvas-prints',
  'canvas prints': 'canvas-prints',
};

function resolveCategory(rawCat: string): { id: string; name: string } {
  const trimmed = rawCat.trim();
  if (!trimmed) {
    const fallback = CATEGORIES[0];
    return { id: fallback?.id || 'general', name: fallback?.name || 'General' };
  }
  const lower = trimmed.toLowerCase();
  const mappedId = CATEGORY_ALIAS_MAP[lower];
  const slug = slugify(trimmed);
  const match = CATEGORIES.find(
    (c) =>
      (mappedId && c.id === mappedId) ||
      c.id.toLowerCase() === lower ||
      c.slug.toLowerCase() === lower ||
      c.name.toLowerCase() === lower ||
      c.id.toLowerCase() === slug
  );
  if (match) {
    return { id: match.id, name: match.name };
  }
  return { id: slug || 'general', name: trimmed };
}

const TITLE_ALIASES = [
  'title',
  'name',
  'productname',
  'producttitle',
  'itemname',
  'item',
  'product',
];

function sheetHasProductTitleColumn(sheet: XLSX.WorkSheet): boolean {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, range: 0, defval: '' });
  const headerRow = Array.isArray(rows[0]) ? rows[0] : [];
  const normalizedHeaders = headerRow.map((h) => normalizeHeader(String(h || '')));
  return normalizedHeaders.some((h) => TITLE_ALIASES.includes(h));
}

function readSheetRowsWithHyperlinks(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  if (!sheet['!ref'] || rows.length === 0) return rows;

  try {
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const headerNames: string[] = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r: range.s.r, c });
      const cell = sheet[addr];
      headerNames[c] = cell ? String(cell.v ?? '').trim() : '';
    }

    for (let r = range.s.r + 1; r <= range.e.r; r++) {
      const rowObj = rows[r - range.s.r - 1];
      if (!rowObj) continue;
      for (let c = range.s.c; c <= range.e.c; c++) {
        const header = headerNames[c];
        if (!header) continue;
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[addr] as (XLSX.CellObject & { l?: { Target?: string } }) | undefined;
        if (cell?.l?.Target) {
          const valStr = String(rowObj[header] ?? '').trim();
          if (!valStr || !/^https?:\/\//i.test(valStr)) {
            rowObj[header] = cell.l.Target;
          }
        }
      }
    }
  } catch {
    // Keep standard sheet_to_json rows if range parsing fails
  }

  return rows;
}

function mapRowToProduct(
  raw: Record<string, unknown>,
  fileIndex: number,
  rowIndex: number
): { product?: AdminProductRecord; error?: string } {
  const row = buildNormalizedRow(raw);

  // Skip completely empty rows
  const hasAnyValue = Object.values(row).some((v) => String(v ?? '').trim() !== '');
  if (!hasAnyValue) {
    return {};
  }

  const title = pickField(row, TITLE_ALIASES);
  if (!title) {
    return { error: `Row ${rowIndex}: Missing product Title / Name` };
  }

  const rawId = pickField(row, ['id', 'sku', 'productid', 'productcode', 'code', 'itemcode']);
  const id =
    rawId ||
    `${slugify(title).slice(0, 20) || 'prod'}-${Date.now().toString(36).slice(-4)}-${fileIndex}${rowIndex}`;

  const rawCategory = pickField(row, ['category', 'categoryid', 'categoryname', 'cat', 'type', 'group']);
  const category = resolveCategory(rawCategory);
  const subcategory = pickField(row, ['subcategory', 'subcat', 'subcategoryname']);

  const priceRaw = pickField(row, [
    'price',
    'priceinr',
    'saleprice',
    'sellingprice',
    'sp',
    'rate',
    'amount',
    'pricedisplay',
  ]);
  const mrpRaw = pickField(row, [
    'originalprice',
    'mrp',
    'mrpinr',
    'listprice',
    'regularprice',
    'actualprice',
  ]);
  const price = Math.max(0, parseNumber(priceRaw, 0));
  const originalPrice = Math.max(price, parseNumber(mrpRaw, price));

  const stockRaw = pickField(row, ['stockqty', 'stock', 'qty', 'quantity', 'inventory', 'units']);
  const stockQty = Math.max(0, Math.round(parseNumber(stockRaw, 10)));

  const inStockRaw = pickField(row, ['instock', 'available', 'status', 'active']);
  const inStock = parseBoolean(inStockRaw, stockQty > 0);

  const badge = pickField(row, ['badge', 'tag', 'label']);
  const rawSpecs = pickField(row, ['specs', 'spec', 'specifications', 'details', 'size', 'dimensions']);
  const specs = rawSpecs || subcategory || '';

  const notes = pickField(row, ['notes', 'note', 'remarks']);
  const rawDescription = pickField(row, ['description', 'desc', 'summary']);
  const description = rawDescription || notes || '';

  const image = pickField(row, [
    'mainimageurl',
    'image',
    'imageurl',
    'img',
    'imgurl',
    'photo',
    'photourl',
    'thumbnail',
    'picture',
    'pictures',
    'absolutesrc',
  ]);

  const productUrl = pickField(row, ['producturl', 'url', 'link', 'productlink', 'productcardhref']);
  const sourcePage = pickField(row, ['sourcepage', 'source', 'sourceurl']);

  const ratingRaw = pickField(row, ['rating', 'stars']);
  const rating = Math.min(5, Math.max(0, parseNumber(ratingRaw, 5.0)));

  const reviewsRaw = pickField(row, ['reviews', 'reviewcount']);
  const reviews = Math.max(0, Math.round(parseNumber(reviewsRaw, 0)));

  const featuredRaw = pickField(row, ['featured', 'isfeatured']);
  const featured = parseBoolean(featuredRaw, false);

  const visibleRaw = pickField(row, ['visible', 'visibleonsite', 'show', 'published']);
  const visibleOnSite = parseBoolean(visibleRaw, true);

  return {
    product: {
      id,
      title,
      category: category.id,
      categoryName: category.name,
      price,
      originalPrice,
      image,
      badge,
      rating,
      reviews,
      specs,
      description,
      inStock,
      stockQty,
      featured,
      visibleOnSite,
      subcategory,
      productUrl,
      sourcePage,
      notes,
    },
  };
}

const SKIP_HELPER_SHEETS = new Set([
  'column guide',
  'category options',
  'categories',
  'instructions',
  'readme',
]);

export async function parseExcelFiles(files: File[]): Promise<ExcelFileParseReport[]> {
  const reports: ExcelFileParseReport[] = [];

  for (let fileIdx = 0; fileIdx < files.length; fileIdx++) {
    const file = files[fileIdx];
    const report: ExcelFileParseReport = {
      fileName: file.name,
      sheetCount: 0,
      validCount: 0,
      skippedCount: 0,
      errors: [],
      products: [],
    };

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      report.sheetCount = workbook.SheetNames.length;

      const candidateSheets = workbook.SheetNames.filter(
        (name) => !SKIP_HELPER_SHEETS.has(name.toLowerCase().trim())
      );

      // Prefer sheets that actually contain a product title column (skips raw scraper backup sheets like "Original Data")
      const structuredSheets = candidateSheets.filter((name) => {
        const sheet = workbook.Sheets[name];
        return sheet ? sheetHasProductTitleColumn(sheet) : false;
      });

      const sheetsToParse =
        structuredSheets.length > 0 ? structuredSheets : candidateSheets;

      for (const sheetName of sheetsToParse) {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) continue;

        const rows = readSheetRowsWithHyperlinks(sheet);
        rows.forEach((rawRow, idx) => {
          const excelRowNum = idx + 2;
          const res = mapRowToProduct(rawRow, fileIdx + 1, excelRowNum);
          if (res.product) {
            report.products.push(res.product);
            report.validCount += 1;
          } else if (res.error) {
            report.skippedCount += 1;
            report.errors.push(`[${sheetName}] ${res.error}`);
          }
        });
      }
    } catch (err) {
      report.errors.push(
        err instanceof Error ? `Failed to read workbook: ${err.message}` : 'Failed to parse Excel file'
      );
    }

    reports.push(report);
  }

  return reports;
}

export function downloadProductExcelTemplate(): void {
  const headers = [
    'Product ID',
    'Product Name',
    'Category',
    'Subcategory',
    'Price (INR)',
    'OriginalPrice',
    'StockQty',
    'InStock',
    'Badge',
    'Specs',
    'Description',
    'Main Image URL',
    'Product URL',
    'Source Page',
    'Notes',
    'Rating',
    'Reviews',
    'Featured',
  ];

  const productsSheet = XLSX.utils.aoa_to_sheet([headers]);
  productsSheet['!cols'] = headers.map((h) => ({ wch: Math.max(14, h.length + 4) }));

  const guideRows = [
    ['Column', 'Required', 'Accepted Aliases / Notes'],
    ['Product Name', 'Yes', 'Product Name, Title, Name, Product Title, Item Name'],
    ['Product ID', 'No', 'Product ID, ID, SKU, Code (auto-generated if blank)'],
    ['Category', 'No', 'Category ID or Name (e.g. Gift Item, Acrylic Photo, Wall Clock, etc.)'],
    ['Subcategory', 'No', 'Subcategory name'],
    ['Price (INR)', 'No', 'Price (INR), Price, Sale Price, Selling Price, Price Display'],
    ['OriginalPrice', 'No', 'OriginalPrice, MRP, List Price (defaults to Price if blank)'],
    ['StockQty', 'No', 'StockQty, Stock, Qty, Quantity (defaults to 10)'],
    ['InStock', 'No', 'true/false, yes/no, 1/0 (auto-derived from StockQty if blank)'],
    ['Main Image URL', 'No', 'Main Image URL, Image, Image URL, Photo URL'],
    ['Product URL', 'No', 'Product URL, URL, Link'],
    ['Source Page', 'No', 'Source Page, Source URL'],
    ['Notes', 'No', 'Notes, Description, Summary'],
    ['Badge', 'No', 'Badge, Tag, Label'],
    ['Specs', 'No', 'Specs, Specifications, Size, Dimensions'],
    ['Rating', 'No', '0 to 5 (defaults to 5)'],
    ['Reviews', 'No', 'Number of reviews (defaults to 0)'],
    ['Featured', 'No', 'true/false (defaults to false)'],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 18 }, { wch: 10 }, { wch: 58 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, productsSheet, 'Products');
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Column Guide');
  XLSX.writeFile(wb, 'hscraft-products-template.xlsx');
}
