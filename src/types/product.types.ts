import { IProduct } from '../app/interface/Product.interface';

// Response types for consistent API responses
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ErrorResponse {
  success: boolean;
  message: string;
  error?: string;
  details?: any;
}

// Validation types
export interface ProductValidationResult {
  isValid: boolean;
  errors: string[];
  data?: IProduct;
}

// Stock management types
export interface StockUpdate {
  sku: string;
  quantity: number;
  operation: 'increment' | 'decrement' | 'set';
}

export interface InventorySummary {
  totalProducts: number;
  publishedProducts: number;
  outOfStockProducts: number;
  lowStockProducts: number;
  totalValue: number;
}

// Filter types for advanced searching
export interface ProductFilters {
  gender?: string[];
  category?: string[];
  priceRange?: { min: number; max: number };
  sizes?: string[];
  colors?: string[];
  brands?: string[];
  tags?: string[];
  inStock?: boolean;
  onSale?: boolean;
  isFeatured?: boolean;
}

// Analytics types
export interface ProductAnalytics {
  productId: string;
  views: number;
  purchases: number;
  revenue: number;
  conversionRate: number;
  averageRating: number;
}

// Bulk operation types
export interface BulkProductUpdate {
  productIds: string[];
  updateData: Partial<IProduct>;
}

export interface BulkStockUpdate {
  updates: StockUpdate[];
}
