// Size level info
export interface IProductVariantSize {
  size: string; // S, M, L, XL
  sku: string; // Unique SKU per size (required)
  stock: number; // Available stock
  price?: number; // Optional (if size wise price changes)
  discountPrice?: number; // For size-based discount
  isAvailable: boolean; // Auto update based on stock
}

// Color variant
export interface IProductVariant {
  color: string; // Black, Gray, Red
  image?: string; // Optional variant image
  sku?: string; // Optional variant SKU
  sizes: IProductVariantSize[]; // Sizes under this color (minimum 1 required)
}

// SEO Meta info (Optional)
export interface IProductSEO {
  title?: string;
  description?: string;
  keywords?: string[];
}

// Main Product interface
export interface IProduct {
  toObject(): IProduct;
  _id?: string;
  name: string;
  slug: string; // SEO friendly URL

  gender: 'men' | 'women' | 'kids';
  category: string; // Hoodie, T-shirt, Pant
  subCategory: string; // Oversized, Polo, Joggers etc

  tags: string[];
  brand?: string;
  fabric?: string;
  description: string;

  price: number; // Base selling price
  compareAtPrice?: number; // For discount UI (old price)
  costPrice?: number; // For profit analytics

  images: string[]; // Minimum 1 image required

  variants: IProductVariant[]; // Minimum 1 variant required

  // Inventory & Status
  trackInventory: boolean; // Enable stock tracking
  status: 'draft' | 'published' | 'out_of_stock' | 'archived';

  // Sections
  isFeatured: boolean;
  isFlashSale: boolean;
  isCombo: boolean;

  // Review & Rating
  rating?: number; // 0 - 5 average
  totalReviews: number;

  // SEO
  seo?: IProductSEO;

  // Virtual fields (computed properties)
  discountPercentage?: number;
  totalStock?: number;

  createdAt?: Date;
  updatedAt?: Date;
}

// Extended interfaces for service layer
export interface ProductQuery {
  gender?: string;
  category?: string;
  subCategory?: string;
  status?: string;
  isFeatured?: boolean;
  isFlashSale?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  tags?: string | string[];
  page?: number;
  limit?: number;
  sort?: string;
}

export interface ProductResponse {
  products: IProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateProductData
  extends Omit<IProduct, '_id' | 'createdAt' | 'updatedAt' | 'discountPercentage' | 'totalStock'> {}

export interface UpdateProductData extends Partial<CreateProductData> {}

// Service method interfaces
export interface IProductService {
  createProduct(data: CreateProductData): Promise<IProduct>;
  getAllProducts(query?: ProductQuery): Promise<ProductResponse>;
  getProductByIdOrSlug(value: string): Promise<IProduct | null>;
  updateProduct(value: string, data: UpdateProductData): Promise<IProduct | null>;
  deleteProduct(value: string): Promise<IProduct | null>;
  getFeaturedProducts(limit?: number): Promise<IProduct[]>;
  getProductsByCategory(category: string, subCategory?: string): Promise<IProduct[]>;
  updateStock(sku: string, quantity: number): Promise<boolean>;
  getLowStockProducts(threshold?: number): Promise<IProduct[]>;
  getProductBySku(sku: string): Promise<IProduct | null>;
}

// Controller request interfaces
export interface CreateProductRequest {
  body: CreateProductData;
}

export interface UpdateProductRequest {
  params: { value: string };
  body: UpdateProductData;
}

export interface GetProductRequest {
  params: { value: string };
}

export interface DeleteProductRequest {
  params: { value: string };
}

export interface GetProductsRequest {
  query: ProductQuery;
}

export interface UpdateStockRequest {
  params: { sku: string };
  body: { quantity: number };
}

export interface GetFeaturedRequest {
  query: { limit?: string };
}

export interface GetCategoryRequest {
  params: { category: string; subCategory?: string };
}

export interface GetLowStockRequest {
  query: { threshold?: string };
}

export interface GetBySkuRequest {
  params: { sku: string };
}
