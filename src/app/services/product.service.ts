import { Types } from 'mongoose';
import {
  CreateProductData,
  IProduct,
  ProductQuery,
  ProductResponse,
  UpdateProductData,
} from '../interface/Product.interface';
import { Product } from '../models/product.model';

class ProductService {
  async createProduct(data: CreateProductData): Promise<IProduct> {
    // Validate and sanitize data before creating
    const sanitizedData = this.sanitizeProductData(data);

    // Validate SKUs with proper error handling
    await this.validateProductSKUs(sanitizedData);

    const product = new Product(sanitizedData);
    return await product.save();
  }

  async updateProduct(value: string, data: UpdateProductData): Promise<IProduct | null> {
    const product = await this.getProductByIdOrSlug(value);
    if (!product) return null;

    // Validate and sanitize update data
    const sanitizedData = this.sanitizeProductData({ ...product.toObject(), ...data });

    // Validate SKUs if variants are being updated
    if (data.variants) {
      await this.validateProductSKUs(sanitizedData, value);
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { $or: [{ _id: value }, { slug: value }] },
      { $set: sanitizedData },
      { new: true, runValidators: true },
    );

    return updatedProduct;
  }

  // Sanitize and normalize product data
  private sanitizeProductData(data: any): any {
    const sanitized = { ...data };

    // Ensure variants is an array
    if (!Array.isArray(sanitized.variants)) {
      sanitized.variants = [];
    }

    // Process each variant
    sanitized.variants = sanitized.variants.map((variant: any) => {
      // Ensure variant has required fields
      const sanitizedVariant = {
        color: variant.color || '',
        image: variant.image || '',
        sku: variant.sku || '',
        sizes: [],
      };

      // Ensure sizes is an array and process each size
      if (Array.isArray(variant.sizes)) {
        sanitizedVariant.sizes = variant.sizes.map((size: any) => ({
          size: size.size || '',
          sku: size.sku || this.generateSKU(variant.color, size.size, data.name),
          stock: Number(size.stock) || 0,
          price: size.price ? Number(size.price) : undefined,
          discountPrice: size.discountPrice ? Number(size.discountPrice) : undefined,
          isAvailable: Boolean(size.isAvailable !== false),
        }));
      }

      return sanitizedVariant;
    });

    // Ensure other array fields are arrays
    if (!Array.isArray(sanitized.tags)) sanitized.tags = [];
    if (!Array.isArray(sanitized.images)) sanitized.images = [];

    // Convert number fields
    if (sanitized.price) sanitized.price = Number(sanitized.price);
    if (sanitized.compareAtPrice) sanitized.compareAtPrice = Number(sanitized.compareAtPrice);
    if (sanitized.costPrice) sanitized.costPrice = Number(sanitized.costPrice);
    if (sanitized.totalReviews) sanitized.totalReviews = Number(sanitized.totalReviews);

    // Set defaults for optional fields
    if (!sanitized.gender) sanitized.gender = 'unisex';
    if (!sanitized.status) sanitized.status = 'draft';
    if (sanitized.trackInventory === undefined) sanitized.trackInventory = true;
    if (sanitized.isFeatured === undefined) sanitized.isFeatured = false;
    if (sanitized.isFlashSale === undefined) sanitized.isFlashSale = false;
    if (sanitized.isCombo === undefined) sanitized.isCombo = false;

    return sanitized;
  }

  // Generate SKU if not provided
  private generateSKU(color: string, size: string, productName: string): string {
    const colorCode = color ? color.substring(0, 3).toUpperCase() : 'DEF';
    const sizeCode = size ? size.toUpperCase() : 'ONE';
    const nameCode = productName
      ? productName.substring(0, 3).toUpperCase().replace(/\s/g, '')
      : 'PRO';

    return `${nameCode}-${colorCode}-${sizeCode}-${Date.now().toString().slice(-4)}`;
  }

  // Improved SKU validation with better error handling
  private async validateProductSKUs(productData: any, excludeProductId?: string): Promise<void> {
    // Skip validation for draft products with no variants
    if (
      productData.status === 'draft' &&
      (!productData.variants || productData.variants.length === 0)
    ) {
      return;
    }

    const skuSet = new Set();

    // Check if variants exists and is iterable
    if (!productData.variants || !Array.isArray(productData.variants)) {
      throw new Error('Product variants must be an array');
    }

    for (const variant of productData.variants) {
      // Check if variant has sizes and it's iterable
      if (!variant.sizes || !Array.isArray(variant.sizes)) {
        throw new Error(`Variant "${variant.color}" must have sizes array`);
      }

      for (const size of variant.sizes) {
        if (!size.sku) {
          throw new Error(`SKU is required for size "${size.size}" in color "${variant.color}"`);
        }

        // Check for duplicate SKUs within the same product
        if (skuSet.has(size.sku)) {
          throw new Error(`Duplicate SKU found: ${size.sku}. SKU must be unique for each size.`);
        }
        skuSet.add(size.sku);

        // Check if SKU exists in other products (only for non-draft products)
        if (productData.status !== 'draft') {
          const filter: any = {
            'variants.sizes.sku': size.sku,
            status: { $ne: 'draft' }, // Only check non-draft products
          };

          if (excludeProductId) {
            filter._id = { $ne: excludeProductId };
          }

          const existingProduct = await Product.findOne(filter);
          if (existingProduct) {
            throw new Error(
              `SKU "${size.sku}" already exists in product: "${existingProduct.name}"`,
            );
          }
        }
      }
    }
  }

  async getAllProducts(query: ProductQuery = {}): Promise<ProductResponse> {
    const {
      gender,
      category,
      subCategory,
      status,
      isFeatured,
      isFlashSale,
      minPrice,
      maxPrice,
      search,
      tags,
      page = 1,
      limit = 10,
      sort = '-createdAt',
    } = query;

    const filter: any = {};

    // Build filter object
    if (gender) filter.gender = gender;
    if (category) filter.category = category;
    if (subCategory) filter.subCategory = subCategory;
    if (status) filter.status = status;
    if (isFeatured !== undefined) filter.isFeatured = isFeatured;
    if (isFlashSale !== undefined) filter.isFlashSale = isFlashSale;

    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    // Search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
      ];
    }

    // Tags filter
    if (tags) {
      const tagsArray = Array.isArray(tags) ? tags : [tags];
      filter.tags = { $in: tagsArray };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(Number(limit)).lean(),
      Product.countDocuments(filter),
    ]);

    return {
      products: products as IProduct[],
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
    };
  }

  async getProductByIdOrSlug(value: string): Promise<IProduct | null> {
    if (Types.ObjectId.isValid(value)) {
      return await Product.findById(value);
    }
    return await Product.findOne({ slug: value.toLowerCase() });
  }

  async deleteProduct(value: string): Promise<IProduct | null> {
    const product = await Product.findOneAndDelete({
      $or: [{ _id: value }, { slug: value }],
    });
    return product;
  }

  async getFeaturedProducts(limit: number = 10): Promise<IProduct[]> {
    return (await Product.find({
      isFeatured: true,
      status: 'published',
    })
      .sort('-createdAt')
      .limit(limit)
      .lean()) as IProduct[];
  }

  async getProductsByCategory(category: string, subCategory?: string): Promise<IProduct[]> {
    const filter: any = {
      category,
      status: 'published',
    };

    if (subCategory) {
      filter.subCategory = subCategory;
    }

    return (await Product.find(filter).sort('-createdAt').lean()) as IProduct[];
  }

  async updateStock(sku: string, quantity: number): Promise<boolean> {
    const result = await Product.findOneAndUpdate(
      { 'variants.sizes.sku': sku },
      { $inc: { 'variants.$[].sizes.$[size].stock': quantity } },
      {
        arrayFilters: [{ 'size.sku': sku }],
        new: true,
      },
    );

    return !!result;
  }

  async getLowStockProducts(threshold: number = 10): Promise<IProduct[]> {
    return (await Product.find({
      status: 'published',
      trackInventory: true,
      $expr: {
        $lt: [
          {
            $sum: {
              $map: {
                input: '$variants',
                as: 'variant',
                in: {
                  $sum: {
                    $map: {
                      input: '$$variant.sizes',
                      as: 'size',
                      in: '$$size.stock',
                    },
                  },
                },
              },
            },
          },
          threshold,
        ],
      },
    }).lean()) as IProduct[];
  }

  async getProductBySku(sku: string): Promise<IProduct | null> {
    return await Product.findOne({ 'variants.sizes.sku': sku });
  }
}

export const productService = new ProductService();
