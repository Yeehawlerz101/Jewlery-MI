import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CSV_PATH = path.join(ROOT, 'data', 'catalog.csv');
const OUT_PRODUCTS = path.join(ROOT, 'src', 'data', 'products.json');
const OUT_INDEX = path.join(ROOT, 'public', 'data', 'catalog-index.json');
const OUT_SNIPCART_DIR = path.join(ROOT, 'public', 'snipcart');

const MARKUP_MULTIPLIER = 2.5;

function computeRetailPrice(wholesaleCost) {
  if (!Number.isFinite(wholesaleCost) || wholesaleCost <= 0) return 1;
  return Math.max(1, Math.round(wholesaleCost * MARKUP_MULTIPLIER));
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') {
        row.push(field);
        field = '';
      } else if (c === '\n') {
        row.push(field.replace(/\r$/, ''));
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
    }
  }
  if (field.length || row.length) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }
  return rows;
}

function cleanText(str) {
  return (str || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function slugify(input) {
  return cleanText(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function mapMetal(quality, code) {
  const q = cleanText(quality);
  const c = cleanText(code).toUpperCase();
  const lower = q.toLowerCase();

  if (lower.includes('platinum') || c === 'PLAT') {
    return { family: 'Platinum', hex: '#d8dce2', label: q || 'Platinum' };
  }
  if (lower.includes('gold-filled') || lower.includes('gold-plated') || c.includes('GF') || c.includes('GP')) {
    const hex = lower.includes('rose') ? '#dca896' : '#dfc174';
    return { family: 'Gold-Filled & Vermeil', hex, label: q || c };
  }
  if (lower.includes('sterling silver') || lower.includes('rhodium') || c.includes('STER')) {
    return { family: 'Sterling Silver', hex: '#d4d7dc', label: q || 'Sterling Silver' };
  }
  if (lower.startsWith('18k')) {
    const hex = lower.includes('white') ? '#e3e5ea' : lower.includes('rose') ? '#e2aa98' : '#d6b040';
    return { family: '18K Gold', hex, label: q };
  }
  if (lower.startsWith('10k')) {
    const hex = lower.includes('white') ? '#e0e2e7' : lower.includes('rose') ? '#ddb09f' : '#cfb05a';
    return { family: '10K Gold', hex, label: q };
  }
  if (lower.startsWith('14k')) {
    if (lower.includes('white') && lower.includes('yellow')) {
      return { family: 'Two-Tone 14K Gold', hex: '#d8c37a', label: q };
    }
    if (lower.includes('white')) return { family: '14K White Gold', hex: '#e2e4e9', label: q };
    if (lower.includes('rose')) return { family: '14K Rose Gold', hex: '#e0a998', label: q };
    return { family: '14K Yellow Gold', hex: '#d4af37', label: q };
  }
  if (lower.includes('titanium')) {
    return { family: 'Titanium', hex: '#9ca3af', label: q || 'Titanium' };
  }
  return { family: 'Other Metals', hex: '#c9cdd4', label: q || c || 'Standard' };
}

function classifyStone(rawStone) {
  const s = cleanText(rawStone);
  if (!s || s === 'N/A' || s === 'Metal Only') {
    return { primaryStone: 'Metal Only', origin: 'Metal Only', group: 'Metal Only' };
  }
  const lower = s.toLowerCase();
  let origin = 'Other';
  if (lower.includes('lab-grown') || lower.includes('lab grown') || lower.includes('synthetic') || lower.includes('created')) {
    origin = 'Lab-Grown';
  } else if (lower.includes('cultured')) {
    origin = 'Cultured';
  } else if (lower.includes('natural')) {
    origin = 'Natural';
  }

  let group = 'Other Gemstones';
  if (lower.includes('diamond')) {
    group = origin === 'Lab-Grown' ? 'Lab-Grown Diamond' : 'Natural Diamond';
  } else if (lower.includes('sapphire')) {
    group = 'Sapphire';
  } else if (lower.includes('emerald')) {
    group = 'Emerald';
  } else if (lower.includes('ruby')) {
    group = 'Ruby';
  } else if (lower.includes('pearl')) {
    group = 'Pearl';
  } else if (lower.includes('opal') || lower.includes('moonstone')) {
    group = 'Opal & Moonstone';
  } else if (lower.includes('garnet') || lower.includes('amethyst') || lower.includes('rhodolite')) {
    group = 'Garnet & Amethyst';
  } else if (lower.includes('topaz') || lower.includes('aquamarine') || lower.includes('tanzanite')) {
    group = 'Topaz & Aquamarine';
  } else if (lower.includes('peridot') || lower.includes('citrine')) {
    group = 'Peridot & Citrine';
  } else if (lower.includes('onyx') || lower.includes('turquoise') || lower.includes('lapis')) {
    group = 'Onyx & Turquoise';
  } else if (lower.includes('morganite') || lower.includes('tourmaline') || lower.includes('alexandrite')) {
    group = 'Morganite & Tourmaline';
  }

  return { primaryStone: s, origin, group };
}

function buildFamilyTitle(groupDesc, productType, primaryStone) {
  let base = cleanText(groupDesc) || productType;
  if (productType === 'Bracelets' && /chain$/i.test(base) && !/bracelet/i.test(base)) {
    base = `${base} Bracelet`;
  }
  if (primaryStone === 'Metal Only') return base;
  const stoneCore = primaryStone
    .replace(/^(Natural|Lab-Grown|Cultured|Imitation)\s+/i, '')
    .split(/\s+/)
    .slice(-1)[0]
    .toLowerCase();
  if (base.toLowerCase().includes(stoneCore)) {
    // e.g. "Button Pearl Stud Earrings" + "Cultured White Freshwater Pearl"
    if (primaryStone.toLowerCase().includes('white')) return `${base} — White`;
    if (primaryStone.toLowerCase().includes('pink')) return `${base} — Pink`;
    if (primaryStone.toLowerCase().includes('black')) return `${base} — Black`;
    return base;
  }
  return `${primaryStone} ${base}`;
}

function parseCarat(str) {
  if (!str) return null;
  const m = str.match(/(\d+)\s+(\d+)\/(\d+)\s*ctw?/i);
  if (m) {
    const v = parseInt(m[1], 10) + parseInt(m[2], 10) / parseInt(m[3], 10);
    return v > 0 && v <= 20 ? Number(v.toFixed(2)) : null;
  }
  const f = str.match(/(\d+)\/(\d+)\s*ctw?/i);
  if (f) {
    const v = parseInt(f[1], 10) / parseInt(f[2], 10);
    return v > 0 && v <= 20 ? Number(v.toFixed(2)) : null;
  }
  const d = str.match(/(\d*\.?\d+)\s*ctw?/i);
  if (d) {
    const v = parseFloat(d[1]);
    return Number.isFinite(v) && v > 0 && v <= 20 ? Number(v.toFixed(2)) : null;
  }
  return null;
}

function normalizeClarity(raw) {
  const s = (raw || '').toUpperCase();
  if (!s || s === 'NONE' || s === 'N/A') return null;
  if (s.includes('VVS') || s.includes('VS')) return 'VS';
  if (s.includes('SI1')) return 'SI1-SI2';
  if (s.includes('SI2') || s.includes('SI3')) return 'SI2-SI3';
  if (s === 'SI' || s.startsWith('SI,') || s.startsWith('SI ')) return 'SI1-SI2';
  if (s.includes('I1') || s.includes('I2') || s.includes('I3')) return 'I1-I3';
  return null;
}

function normalizeColor(colRaw, clarRaw) {
  const s = `${colRaw || ''} ${clarRaw || ''}`.toUpperCase();
  if (s.includes('F+') || s.includes('FG') || s.includes('F-G') || s.includes('D-E') || s.includes('E-F')) return 'F-G';
  if (s.includes('GHI') || s.includes('G-I')) return 'G-I';
  if (s.includes('G-H') || s.includes('GH') || s.includes('G+') || s.includes('H+')) return 'G-H';
  return null;
}

const CLARITY_ORDER = ['VS', 'SI1-SI2', 'SI2-SI3', 'I1-I3'];
const COLOR_ORDER = ['F-G', 'G-H', 'G-I'];

function collectImages(row, idx) {
  const cols = [
    'FullySetImage1',
    'FullySetImage2',
    'FullySetImage3',
    'FullySetImage4',
    'FullySetImage5',
    'Image1',
    'Image2',
    'Image3',
    'GroupImage1',
    'GroupImage2',
    'GroupImage3',
  ];
  const seen = new Set();
  const out = [];
  for (const col of cols) {
    const url = cleanText(row[idx[col]]);
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

const VariantSchema = z.object({
  id: z.string(),
  sku: z.string(),
  title: z.string(),
  price: z.number().positive(),
  status: z.string(),
  inStock: z.boolean(),
  onHand: z.number().int().nonnegative(),
  leadTimeDays: z.number().int().nonnegative(),
  metal: z.string(),
  metalCode: z.string(),
  metalFamily: z.string(),
  metalColorHex: z.string(),
  gramWeight: z.number().nonnegative(),
  unitOfSale: z.string(),
  ringSizable: z.boolean(),
  ringSize: z.string(),
  stoneSize: z.string(),
  stoneShape: z.string(),
  caratWeight: z.string(),
  diamondClarity: z.string(),
  diamondColor: z.string(),
  length: z.string(),
  width: z.string(),
  claspOrClosure: z.string(),
  finish: z.string(),
  specLabel: z.string(),
  images: z.array(z.string()).min(1),
  video: z.string().nullable(),
  specs: z.record(z.string(), z.string()),
});

const ProductFamilySchema = z.object({
  slug: z.string(),
  series: z.string(),
  title: z.string(),
  groupDescription: z.string(),
  productType: z.string(),
  line: z.string(),
  subCategory: z.string(),
  styleTag: z.string(),
  primaryStone: z.string(),
  stoneOrigin: z.enum(['Natural', 'Lab-Grown', 'Cultured', 'Metal Only', 'Other']),
  stoneGroup: z.string(),
  stoneShapes: z.array(z.string()),
  clarityGrades: z.array(z.string()),
  colorGrades: z.array(z.string()),
  minCarat: z.number().nonnegative().nullable(),
  maxCarat: z.number().nonnegative().nullable(),
  minPrice: z.number().positive(),
  maxPrice: z.number().positive(),
  inStockCount: z.number().int().nonnegative(),
  readyToShip: z.boolean(),
  ringSizable: z.boolean(),
  hasVideo: z.boolean(),
  minLeadTimeDays: z.number().int().nonnegative(),
  metals: z.array(z.string()),
  metalSwatches: z.array(
    z.object({
      metal: z.string(),
      metalFamily: z.string(),
      hex: z.string(),
      price: z.number().positive(),
      image: z.string(),
      sku: z.string(),
      inStock: z.boolean(),
    })
  ),
  defaultSku: z.string(),
  primaryImage: z.string(),
  secondaryImage: z.string(),
  variantCount: z.number().int().positive(),
  variants: z.array(VariantSchema).min(1),
});

function main() {
  const start = Date.now();
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`Catalog CSV not found at ${CSV_PATH}`);
  }

  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  const rows = parseCSV(raw);
  const headers = rows[0];
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]));

  const excludedStatuses = new Set(['Mountings', 'Semi-Set', 'Custom Lengths']);
  const groups = new Map();
  let excludedCount = 0;
  let keptSkus = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 10) continue;

    const productType = cleanText(r[idx.ProductType]);
    const cat1 = cleanText(r[idx.MerchandisingCategory1]);
    const cat2 = cleanText(r[idx.MerchandisingCategory2]);
    const images = collectImages(r, idx);

    if (
      productType === 'Bulk Chain' ||
      cat1 === 'Findings Components' ||
      excludedStatuses.has(cat2) ||
      images.length === 0
    ) {
      excludedCount++;
      continue;
    }

    const elems = {};
    for (let n = 1; n <= 15; n++) {
      const name = cleanText(r[idx[`DescriptiveElementName${n}`]]);
      const val = cleanText(r[idx[`DescriptiveElementValue${n}`]]);
      if (name && val && val !== 'N/A') {
        elems[name.toLowerCase()] = val;
      }
    }

    const sku = cleanText(r[idx.Sku]);
    const id = cleanText(r[idx.Id]) || sku;
    const series = (elems['series'] || sku.split(':')[0] || id).toUpperCase();
    const groupDescription = cleanText(r[idx.GroupDescription]) || cleanText(r[idx.Description]);
    const rawStone = elems['primary stone type'] || elems['stone type'] || '';
    const stoneInfo = classifyStone(rawStone);

    const groupKey = `${series}||${productType}||${groupDescription}||${stoneInfo.primaryStone}`;
    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        series,
        productType,
        groupDescription,
        line: cat1 || 'Fine Jewelry',
        subCategory: cleanText(r[idx.MerchandisingCategory4]) || cleanText(r[idx.MerchandisingCategory3]) || productType,
        styleTag: cleanText(r[idx.MerchandisingCategory5]),
        stoneInfo,
        variants: [],
      });
    }

    const rawPrice = parseFloat(r[idx.Price]);
    const retailPrice = computeRetailPrice(rawPrice);
    const status = cleanText(r[idx.Status]) || 'Made To Order';
    const onHand = Math.max(0, parseInt(r[idx.OnHand] || '0', 10) || 0);
    const inStock = status === 'In Stock' || onHand > 0;
    const leadTimeDays = Math.max(1, parseInt(r[idx.LeadTime] || (inStock ? '1' : '7'), 10) || 7);

    const qualityRaw = elems['quality'] || cleanText(r[idx.QualityCatalogValue]);
    const metalCode = cleanText(r[idx.QualityCatalogValue]);
    const metalInfo = mapMetal(qualityRaw, metalCode);

    const jewelryStateCol = cleanText(r[idx.JewelryState]);
    const ctwFromState = jewelryStateCol.toUpperCase().includes('CTW') ? jewelryStateCol : '';
    const caratWeight =
      ctwFromState ||
      elems['primary stone size :: ctw'] ||
      cleanText(r[idx.TotalDiamondCaratWeight]) ||
      '';

    const stoneSize = elems['stone size'] || elems['primary stone size'] || '';
    const stoneShape = elems['primary stone shape'] || elems['stone shape'] || '';
    const diamondClarity = cleanText(r[idx.DiamondClarity]) === 'N/A' ? '' : cleanText(r[idx.DiamondClarity]) || elems['clarity/color'] || '';
    const diamondColor = cleanText(r[idx.DiamondColor]) === 'N/A' ? '' : cleanText(r[idx.DiamondColor]);
    const length = elems['necklace length'] || elems['length'] || '';
    const width = elems['width'] || '';
    const claspOrClosure = elems['closure'] || elems['clasp type'] || '';
    const finish = elems['finish state'] || elems['finished state'] || elems['surface finish'] || '';
    const ringSize = cleanText(r[idx.RingSize]);
    const ringSizable = cleanText(r[idx.RingSizable]) === 'Y';
    const gramWeight = parseFloat(r[idx.GramWeight]) || 0;
    const unitOfSale = cleanText(r[idx.UnitOfSale]) || 'Each';
    const video = cleanText(r[idx.Video]) || cleanText(r[idx.GroupVideo]) || null;

    const specParts = [];
    if (caratWeight) specParts.push(caratWeight);
    else if (stoneSize) specParts.push(stoneSize);
    if (length) specParts.push(length);
    if (width) specParts.push(width);
    if (ringSize) specParts.push(`Size ${ringSize}`);
    if (!specParts.length && claspOrClosure) specParts.push(claspOrClosure);
    if (!specParts.length && finish) specParts.push(finish);

    const specs = {};
    if (metalInfo.label) specs['Metal'] = metalInfo.label;
    if (stoneInfo.primaryStone !== 'Metal Only') specs['Stone'] = stoneInfo.primaryStone;
    if (stoneShape) specs['Stone Shape'] = stoneShape;
    if (caratWeight) specs['Carat Weight'] = caratWeight;
    if (stoneSize) specs['Stone Size'] = stoneSize;
    if (diamondClarity) specs['Clarity'] = diamondClarity;
    if (diamondColor) specs['Color'] = diamondColor;
    if (length) specs['Length'] = length;
    if (width) specs['Width'] = width;
    if (ringSize) specs['Ring Size'] = ringSizable ? `${ringSize} (Sizable)` : ringSize;
    if (claspOrClosure) specs['Closure'] = claspOrClosure;
    if (finish) specs['Finish'] = finish;
    if (gramWeight > 0) specs['Weight'] = `${gramWeight} g`;
    specs['Unit'] = unitOfSale;
    specs['SKU'] = sku;

    groups.get(groupKey).variants.push({
      id,
      sku,
      title: cleanText(r[idx.Description]) || groupDescription,
      price: retailPrice,
      status,
      inStock,
      onHand,
      leadTimeDays,
      metal: metalInfo.label,
      metalCode,
      metalFamily: metalInfo.family,
      metalColorHex: metalInfo.hex,
      gramWeight,
      unitOfSale,
      ringSizable,
      ringSize,
      stoneSize,
      stoneShape,
      caratWeight,
      diamondClarity,
      diamondColor,
      length,
      width,
      claspOrClosure,
      finish,
      specLabel: specParts.join(' · ') || 'Standard',
      images,
      video,
      specs,
    });
    keptSkus++;
  }

  const usedSlugs = new Set();
  const families = [];
  const indexItems = [];

  fs.mkdirSync(path.dirname(OUT_PRODUCTS), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_INDEX), { recursive: true });
  fs.rmSync(OUT_SNIPCART_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_SNIPCART_DIR, { recursive: true });

  const categoryCounts = new Map();
  const metalCounts = new Map();
  const stoneGroupCounts = new Map();
  const stoneOriginCounts = new Map();
  const lineCounts = new Map();
  const shapeCounts = new Map();
  const styleTagCounts = new Map();
  const clarityCounts = new Map();
  const colorCounts = new Map();
  let globalMinPrice = Infinity;
  let globalMaxPrice = 0;
  let globalMinCarat = Infinity;
  let globalMaxCarat = 0;
  let zodErrors = 0;

  for (const g of groups.values()) {
    // Sort variants: inStock first, then price asc
    g.variants.sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      return a.price - b.price;
    });

    // Ensure unique (metal, specLabel) within family
    const seenPairs = new Map();
    for (const v of g.variants) {
      const k = `${v.metal}||${v.specLabel}`;
      const count = seenPairs.get(k) || 0;
      seenPairs.set(k, count + 1);
      if (count > 0) {
        const suffix = v.sku.split(':')[1] || String(count + 1);
        v.specLabel = `${v.specLabel} (${suffix})`;
      }
    }

    const title = buildFamilyTitle(g.groupDescription, g.productType, g.stoneInfo.primaryStone);
    const baseSlug = slugify(`${title}-${g.series}`) || slugify(g.series);
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    usedSlugs.add(slug);

    const swatchMap = new Map();
    const metalFamiliesSet = new Set();
    const stoneShapesSet = new Set();
    const claritySet = new Set();
    const colorSet = new Set();
    let minCarat = Infinity;
    let maxCarat = 0;
    let minPrice = Infinity;
    let maxPrice = 0;
    let inStockCount = 0;
    let ringSizable = false;
    let hasVideo = false;
    let minLeadTimeDays = Infinity;

    for (const v of g.variants) {
      if (v.price < minPrice) minPrice = v.price;
      if (v.price > maxPrice) maxPrice = v.price;
      if (v.inStock) inStockCount++;
      if (v.ringSizable) ringSizable = true;
      if (v.video) hasVideo = true;
      if (v.leadTimeDays < minLeadTimeDays) minLeadTimeDays = v.leadTimeDays;
      if (v.stoneShape && v.stoneShape !== 'None') stoneShapesSet.add(v.stoneShape);
      const cl = normalizeClarity(v.diamondClarity);
      if (cl) claritySet.add(cl);
      const co = normalizeColor(v.diamondColor, v.diamondClarity);
      if (co) colorSet.add(co);
      const ct = parseCarat(v.caratWeight) ?? parseCarat(v.title);
      if (ct !== null) {
        if (ct < minCarat) minCarat = ct;
        if (ct > maxCarat) maxCarat = ct;
      }

      metalFamiliesSet.add(v.metalFamily);
      if (!swatchMap.has(v.metal)) {
        swatchMap.set(v.metal, {
          metal: v.metal,
          metalFamily: v.metalFamily,
          hex: v.metalColorHex,
          price: v.price,
          image: v.images[0],
          sku: v.sku,
          inStock: v.inStock,
        });
      }
    }

    const defaultVariant = g.variants[0];
    const primaryImage = defaultVariant.images[0];
    const secondaryImage = defaultVariant.images[1] || defaultVariant.images[0];
    const readyToShip = inStockCount > 0;
    const metals = [...metalFamiliesSet];
    const metalSwatches = [...swatchMap.values()].slice(0, 8);
    const stoneShapes = [...stoneShapesSet];
    const clarityGrades = CLARITY_ORDER.filter((x) => claritySet.has(x));
    const colorGrades = COLOR_ORDER.filter((x) => colorSet.has(x));
    const famMinCarat = minCarat === Infinity ? null : minCarat;
    const famMaxCarat = maxCarat === 0 ? null : maxCarat;

    const family = {
      slug,
      series: g.series,
      title,
      groupDescription: g.groupDescription,
      productType: g.productType,
      line: g.line,
      subCategory: g.subCategory,
      styleTag: g.styleTag,
      primaryStone: g.stoneInfo.primaryStone,
      stoneOrigin: g.stoneInfo.origin,
      stoneGroup: g.stoneInfo.group,
      stoneShapes,
      clarityGrades,
      colorGrades,
      minCarat: famMinCarat,
      maxCarat: famMaxCarat,
      minPrice,
      maxPrice,
      inStockCount,
      readyToShip,
      ringSizable,
      hasVideo,
      minLeadTimeDays,
      metals,
      metalSwatches,
      defaultSku: defaultVariant.sku,
      primaryImage,
      secondaryImage,
      variantCount: g.variants.length,
      variants: g.variants,
    };

    const parsed = ProductFamilySchema.safeParse(family);
    if (!parsed.success) {
      zodErrors++;
      if (zodErrors <= 3) console.error('Zod error on', slug, parsed.error.issues);
      continue;
    }

    families.push(parsed.data);

    // Emit Snipcart static product validation JSON
    const basePrefix = (process.env.SITE_BASE || '').replace(/\/$/, '');
    const snipcartPayload = parsed.data.variants.map((v) => ({
      id: v.sku,
      price: Number(v.price.toFixed(2)),
      url: `${basePrefix}/snipcart/${slug}.json`,
      name: `${title} — ${v.metal} (${v.specLabel})`,
    }));
    fs.writeFileSync(path.join(OUT_SNIPCART_DIR, `${slug}.json`), JSON.stringify(snipcartPayload));

    // Track facets & bounds
    if (minPrice < globalMinPrice) globalMinPrice = minPrice;
    if (maxPrice > globalMaxPrice) globalMaxPrice = maxPrice;
    if (famMinCarat !== null && famMinCarat < globalMinCarat) globalMinCarat = famMinCarat;
    if (famMaxCarat !== null && famMaxCarat > globalMaxCarat) globalMaxCarat = famMaxCarat;

    categoryCounts.set(g.productType, (categoryCounts.get(g.productType) || 0) + 1);
    for (const mf of metals) {
      if (!metalCounts.has(mf)) metalCounts.set(mf, { count: 0, hex: metalSwatches.find((s) => s.metalFamily === mf)?.hex || '#d4d7dc' });
      metalCounts.get(mf).count++;
    }
    stoneGroupCounts.set(g.stoneInfo.group, (stoneGroupCounts.get(g.stoneInfo.group) || 0) + 1);
    stoneOriginCounts.set(g.stoneInfo.origin, (stoneOriginCounts.get(g.stoneInfo.origin) || 0) + 1);
    lineCounts.set(g.line, (lineCounts.get(g.line) || 0) + 1);
    for (const sh of stoneShapes) shapeCounts.set(sh, (shapeCounts.get(sh) || 0) + 1);
    if (g.styleTag) styleTagCounts.set(g.styleTag, (styleTagCounts.get(g.styleTag) || 0) + 1);
    for (const cl of clarityGrades) clarityCounts.set(cl, (clarityCounts.get(cl) || 0) + 1);
    for (const co of colorGrades) colorCounts.set(co, (colorCounts.get(co) || 0) + 1);

    indexItems.push({
      slug,
      series: g.series,
      title,
      productType: g.productType,
      line: g.line,
      subCategory: g.subCategory,
      styleTag: g.styleTag,
      primaryStone: g.stoneInfo.primaryStone,
      stoneOrigin: g.stoneInfo.origin,
      stoneGroup: g.stoneInfo.group,
      stoneShapes,
      clarityGrades,
      colorGrades,
      minCarat: famMinCarat,
      maxCarat: famMaxCarat,
      minPrice,
      maxPrice,
      readyToShip,
      inStockCount,
      ringSizable,
      hasVideo,
      minLeadTimeDays,
      metals,
      metalSwatches,
      defaultSku: defaultVariant.sku,
      primaryImage,
      secondaryImage,
      variantCount: g.variants.length,
    });
  }

  // Sort families & index items: readyToShip first, then variantCount desc
  const featuredSort = (a, b) => {
    if (a.readyToShip !== b.readyToShip) return a.readyToShip ? -1 : 1;
    if (b.inStockCount !== a.inStockCount) return b.inStockCount - a.inStockCount;
    return b.variantCount - a.variantCount;
  };
  families.sort(featuredSort);
  indexItems.sort(featuredSort);

  fs.writeFileSync(OUT_PRODUCTS, JSON.stringify(families));

  const toSortedFacet = (map) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([value, count]) => ({ value, count }));

  const indexFile = {
    generatedAt: new Date().toISOString(),
    totalFamilies: families.length,
    totalSkus: keptSkus,
    priceBounds: {
      min: globalMinPrice === Infinity ? 0 : globalMinPrice,
      max: globalMaxPrice,
    },
    caratBounds: {
      min: globalMinCarat === Infinity ? 0 : globalMinCarat,
      max: globalMaxCarat || 12,
    },
    facets: {
      categories: toSortedFacet(categoryCounts),
      metals: [...metalCounts.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .map(([value, info]) => ({ value, count: info.count, hex: info.hex })),
      stoneGroups: toSortedFacet(stoneGroupCounts),
      stoneOrigins: toSortedFacet(stoneOriginCounts),
      lines: toSortedFacet(lineCounts),
      stoneShapes: toSortedFacet(shapeCounts),
      styleTags: toSortedFacet(styleTagCounts),
      clarityGrades: CLARITY_ORDER.filter((v) => clarityCounts.has(v)).map((v) => ({ value: v, count: clarityCounts.get(v) })),
      colorGrades: COLOR_ORDER.filter((v) => colorCounts.has(v)).map((v) => ({ value: v, count: colorCounts.get(v) })),
    },
    items: indexItems,
  };

  fs.writeFileSync(OUT_INDEX, JSON.stringify(indexFile));

  const elapsed = ((Date.now() - start) / 1000).toFixed(2);
  const indexKB = (fs.statSync(OUT_INDEX).size / 1024).toFixed(1);
  console.log(
    `[ingest-catalog] Done in ${elapsed}s | Kept SKUs: ${keptSkus} (excluded ${excludedCount}) | Families: ${families.length} | Zod errors: ${zodErrors} | catalog-index.json: ${indexKB} KB`
  );
  if (zodErrors > 0) process.exitCode = 1;
}

main();
