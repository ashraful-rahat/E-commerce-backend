import { Document, model, Schema } from 'mongoose';
import { IProduct } from '../interface/Product.interface';

// Size Schema - FIXED: unique: true removed
const ProductVariantSizeSchema = new Schema(
  {
    size: { type: String, required: [true, 'Size is required'] },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      // unique: true removed to avoid duplicate index
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    price: { type: Number, min: 0 },
    discountPrice: { type: Number, min: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

// Variant Schema
const ProductVariantSchema = new Schema(
  {
    color: { type: String, required: [true, 'Color is required'] },
    image: { type: String },
    sku: { type: String },
    sizes: {
      type: [ProductVariantSizeSchema],
      required: [true, 'At least one size is required'],
      validate: {
        validator: function (sizes: any[]) {
          return sizes && sizes.length > 0;
        },
        message: 'At least one size variant is required',
      },
    },
  },
  { _id: false },
);

// SEO Schema
const ProductSEOSchema = new Schema(
  {
    title: { type: String },
    description: { type: String },
    keywords: { type: [String] },
  },
  { _id: false },
);

// Define interfaces for subdocuments
interface IProductVariantSize {
  size: string;
  sku: string;
  stock: number;
  price?: number;
  discountPrice?: number;
  isAvailable: boolean;
}

interface IProductVariant {
  color: string;
  image?: string;
  sku?: string;
  sizes: IProductVariantSize[];
}

interface IProductSEO {
  title?: string;
  description?: string;
  keywords?: string[];
}

// Main Product Schema - FIXED VERSION
const ProductSchema = new Schema<IProduct & Document>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    gender: {
      type: String,
      enum: {
        values: ['men', 'women', 'kids'],
        message: 'Gender must be men, women, or kids',
      },
      required: [true, 'Gender is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    subCategory: {
      type: String,
      required: [true, 'Sub-category is required'],
      trim: true,
    },
    tags: { type: [String], default: [] },
    brand: { type: String, trim: true },
    fabric: { type: String, trim: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: {
      type: Number,
      min: [0, 'Compare price cannot be negative'],
      validate: {
        validator: function (this: IProduct, value: number) {
          return !value || value >= this.price;
        },
        message: 'Compare price must be greater than or equal to price',
      },
    },
    costPrice: {
      type: Number,
      min: [0, 'Cost price cannot be negative'],
    },
    // FIXED: images field
    images: {
      type: [String],
      required: [true, 'At least one image is required'],
      validate: {
        validator: function (this: any, images: string[]) {
          return Array.isArray(images) && images.length > 0;
        },
        message: 'At least one product image is required',
      } as any, // Type assertion to fix TypeScript issue
    },
    // FIXED: variants field
    variants: {
      type: [ProductVariantSchema],
      required: [true, 'Product variants are required'],
      validate: {
        validator: function (this: any, variants: any[]) {
          return Array.isArray(variants) && variants.length > 0;
        },
        message: 'At least one product variant is required',
      } as any, // Type assertion to fix TypeScript issue
    },
    trackInventory: { type: Boolean, default: true },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'out_of_stock', 'archived'],
        message: 'Status must be draft, published, out_of_stock, or archived',
      },
      default: 'draft',
    },
    isFeatured: { type: Boolean, default: false },
    isFlashSale: { type: Boolean, default: false },
    isCombo: { type: Boolean, default: false },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot exceed 5'],
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    seo: { type: ProductSEOSchema },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Indexes for better query performance - FIXED: Duplicate index removed
ProductSchema.index({ slug: 1 });
ProductSchema.index({ category: 1, subCategory: 1 });
ProductSchema.index({ gender: 1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ isFeatured: 1 });
ProductSchema.index({ isFlashSale: 1 });
// 'variants.sizes.sku': 1 index REMOVED to avoid duplicate

// Virtual for discount percentage
ProductSchema.virtual('discountPercentage').get(function (this: IProduct) {
  if (this.compareAtPrice && this.compareAtPrice > this.price) {
    return Math.round(((this.compareAtPrice - this.price) / this.compareAtPrice) * 100);
  }
  return 0;
});

// Virtual for total stock
ProductSchema.virtual('totalStock').get(function (this: IProduct) {
  return this.variants.reduce((total, variant) => {
    return total + variant.sizes.reduce((sizeTotal, size) => sizeTotal + size.stock, 0);
  }, 0);
});

// Auto update `isAvailable` based on stock and product status
ProductSchema.pre('save', function (next) {
  const product = this as unknown as IProduct & Document;

  // Update variant size availability
  let totalStock = 0;

  product.variants.forEach((variant) => {
    variant.sizes.forEach((size) => {
      size.isAvailable = size.stock > 0;
      totalStock += size.stock;
    });
  });

  // Auto-update product status based on stock
  if (product.trackInventory) {
    if (totalStock === 0 && product.status !== 'archived') {
      product.status = 'out_of_stock';
    } else if (totalStock > 0 && product.status === 'out_of_stock') {
      product.status = 'published';
    }
  }

  next();
});

// Middleware to validate SKU uniqueness across sizes
ProductSchema.pre('save', async function (next) {
  const product = this as unknown as IProduct & Document;

  const skuSet = new Set();
  for (const variant of product.variants) {
    for (const size of variant.sizes) {
      if (skuSet.has(size.sku)) {
        return next(new Error(`Duplicate SKU found: ${size.sku}`));
      }
      skuSet.add(size.sku);

      // Check if SKU exists in other products
      const existingProduct = await model('Product').findOne({
        _id: { $ne: product._id },
        'variants.sizes.sku': size.sku,
      });

      if (existingProduct) {
        return next(new Error(`SKU ${size.sku} already exists in another product`));
      }
    }
  }

  next();
});

export const Product = model<IProduct & Document>('Product', ProductSchema);
