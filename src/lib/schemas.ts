import { z } from 'zod';

export const VariantSchema = z.object({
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

export type ProductVariant = z.infer<typeof VariantSchema>;

export const MetalSwatchSchema = z.object({
  metal: z.string(),
  metalFamily: z.string(),
  hex: z.string(),
  price: z.number().positive(),
  image: z.string(),
  sku: z.string(),
  inStock: z.boolean(),
});

export type MetalSwatch = z.infer<typeof MetalSwatchSchema>;

export const ProductFamilySchema = z.object({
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
  metalSwatches: z.array(MetalSwatchSchema),
  defaultSku: z.string(),
  primaryImage: z.string(),
  secondaryImage: z.string(),
  variantCount: z.number().int().positive(),
  variants: z.array(VariantSchema).min(1),
});

export type ProductFamily = z.infer<typeof ProductFamilySchema>;

export const CatalogIndexItemSchema = z.object({
  slug: z.string(),
  series: z.string(),
  title: z.string(),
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
  readyToShip: z.boolean(),
  inStockCount: z.number().int().nonnegative(),
  ringSizable: z.boolean(),
  hasVideo: z.boolean(),
  minLeadTimeDays: z.number().int().nonnegative(),
  metals: z.array(z.string()),
  metalSwatches: z.array(MetalSwatchSchema),
  defaultSku: z.string(),
  primaryImage: z.string(),
  secondaryImage: z.string(),
  variantCount: z.number().int().positive(),
});

export type CatalogIndexItem = z.infer<typeof CatalogIndexItemSchema>;

export const FacetCountSchema = z.object({
  value: z.string(),
  count: z.number().int().nonnegative(),
  hex: z.string().optional(),
});

export const CatalogIndexFileSchema = z.object({
  generatedAt: z.string(),
  totalFamilies: z.number().int().nonnegative(),
  totalSkus: z.number().int().nonnegative(),
  priceBounds: z.object({
    min: z.number().nonnegative(),
    max: z.number().positive(),
  }),
  caratBounds: z.object({
    min: z.number().nonnegative(),
    max: z.number().positive(),
  }),
  facets: z.object({
    categories: z.array(FacetCountSchema),
    metals: z.array(FacetCountSchema),
    stoneGroups: z.array(FacetCountSchema),
    stoneOrigins: z.array(FacetCountSchema),
    lines: z.array(FacetCountSchema),
    stoneShapes: z.array(FacetCountSchema),
    styleTags: z.array(FacetCountSchema),
    clarityGrades: z.array(FacetCountSchema),
    colorGrades: z.array(FacetCountSchema),
  }),
  items: z.array(CatalogIndexItemSchema),
});

export type CatalogIndexFile = z.infer<typeof CatalogIndexFileSchema>;

export const SortOptionSchema = z.enum([
  'featured',
  'price-asc',
  'price-desc',
  'lead-time',
  'variants',
]);

export type SortOption = z.infer<typeof SortOptionSchema>;

export const FilterStateSchema = z.object({
  q: z.string().default(''),
  category: z.array(z.string()).default([]),
  metal: z.array(z.string()).default([]),
  stoneGroup: z.array(z.string()).default([]),
  stoneOrigin: z.array(z.string()).default([]),
  line: z.array(z.string()).default([]),
  shape: z.array(z.string()).default([]),
  style: z.array(z.string()).default([]),
  clarity: z.array(z.string()).default([]),
  color: z.array(z.string()).default([]),
  priceMin: z.number().nonnegative().nullable().default(null),
  priceMax: z.number().nonnegative().nullable().default(null),
  caratMin: z.number().nonnegative().nullable().default(null),
  caratMax: z.number().nonnegative().nullable().default(null),
  readyToShip: z.boolean().default(false),
  ringSizable: z.boolean().default(false),
  sort: SortOptionSchema.default('featured'),
  page: z.number().int().min(1).default(1),
});

export type FilterState = z.infer<typeof FilterStateSchema>;

export const CartItemSchema = z.object({
  sku: z.string(),
  slug: z.string(),
  title: z.string(),
  metal: z.string(),
  specLabel: z.string(),
  price: z.number().positive(),
  quantity: z.number().int().min(1).max(99),
  image: z.string(),
  leadTimeDays: z.number().int().nonnegative(),
  inStock: z.boolean(),
});

export type CartItem = z.infer<typeof CartItemSchema>;
