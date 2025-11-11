import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import { productService } from '../services/product.service';

class ProductController {
  /**
   * Create product
   */
  createProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Handle file uploads
      const images = req.files as Express.Multer.File[];
      const imageUrls = images?.map((file) => file.path) || [];

      // Parse JSON fields with proper error handling
      let variants = [];
      let seo = {};
      let tags = [];

      try {
        variants = req.body.variants ? JSON.parse(req.body.variants) : [];
      } catch (error) {
        res.status(400).json({
          success: false,
          message: 'Invalid variants data format',
          error: 'Variants must be a valid JSON array',
        });
      }

      try {
        seo = req.body.seo ? JSON.parse(req.body.seo) : {};
      } catch (error) {
        seo = {};
      }

      try {
        tags = req.body.tags
          ? Array.isArray(req.body.tags)
            ? req.body.tags
            : [req.body.tags]
          : [];
      } catch (error) {
        tags = [];
      }

      const productData = {
        ...req.body,
        images: imageUrls,
        variants,
        seo,
        tags,
        // Convert number fields with fallbacks
        price: Number(req.body.price) || 0,
        compareAtPrice: req.body.compareAtPrice ? Number(req.body.compareAtPrice) : undefined,
        costPrice: req.body.costPrice ? Number(req.body.costPrice) : undefined,
        totalReviews: Number(req.body.totalReviews) || 0,
        // Convert boolean fields with fallbacks
        trackInventory: req.body.trackInventory !== 'false',
        isFeatured: req.body.isFeatured === 'true',
        isFlashSale: req.body.isFlashSale === 'true',
        isCombo: req.body.isCombo === 'true',
      };

      const result = await productService.createProduct(productData);

      res.status(httpStatus.CREATED).json({
        success: true,
        message: 'Product created successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Product creation error:', error);

      // User-friendly error messages
      let errorMessage = 'Failed to create product';
      if (error.message.includes('SKU')) {
        errorMessage = error.message;
      } else if (error.message.includes('duplicate')) {
        errorMessage = 'A product with this slug or SKU already exists';
      } else if (error.message.includes('validation failed')) {
        errorMessage = 'Please check your product data and try again';
      }

      res.status(400).json({
        success: false,
        message: errorMessage,
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  };

  /**
   * Get all products with filtering and pagination
   */
  getAllProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await productService.getAllProducts(req.query);

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Products retrieved successfully',
        data: result.products,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get single product by ID or slug
   */
  getSingleProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { value } = req.params;
      const result = await productService.getProductByIdOrSlug(value);

      if (!result) {
        return this.sendErrorResponse(res, httpStatus.NOT_FOUND, 'Product not found');
      }

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Product retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update product
   */
  updateProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { value } = req.params;

      // Handle file uploads
      const images = req.files as Express.Multer.File[];
      const imageUrls = images?.map((file) => file.path) || [];

      // Get existing product
      const existingProduct = await productService.getProductByIdOrSlug(value);
      if (!existingProduct) {
        res.status(httpStatus.NOT_FOUND).json({
          success: false,
          message: 'Product not found',
        });
        return;
      }

      // Parse update data with error handling
      let variants;
      let seo;
      let tags;

      try {
        variants = req.body.variants ? JSON.parse(req.body.variants) : undefined;
      } catch (error) {
        res.status(400).json({
          success: false,
          message: 'Invalid variants data format',
        });
        return; // ← ADD THIS RETURN
      }

      try {
        seo = req.body.seo ? JSON.parse(req.body.seo) : undefined;
      } catch (error) {
        res.status(400).json({
          success: false,
          message: 'Invalid seo data format',
        });
        return; // ← ADD THIS RETURN
      }

      try {
        tags = req.body.tags
          ? Array.isArray(req.body.tags)
            ? req.body.tags
            : [req.body.tags]
          : undefined;
      } catch (error) {
        res.status(400).json({
          success: false,
          message: 'Invalid tags data format',
        });
        return; // ← ADD THIS RETURN
      }

      const updateData: any = {
        ...req.body,
        variants,
        seo,
        tags,
      };

      // Handle images - combine existing and new images
      if (imageUrls.length > 0) {
        updateData.images = [...(existingProduct.images || []), ...imageUrls];
      } else {
        // If no new images, preserve existing images
        updateData.images = existingProduct.images || [];
      }

      // Convert number fields
      if (req.body.price) updateData.price = Number(req.body.price);
      if (req.body.compareAtPrice) updateData.compareAtPrice = Number(req.body.compareAtPrice);
      if (req.body.costPrice) updateData.costPrice = Number(req.body.costPrice);
      if (req.body.totalReviews) updateData.totalReviews = Number(req.body.totalReviews);

      // Convert boolean fields
      if (req.body.trackInventory !== undefined)
        updateData.trackInventory = req.body.trackInventory !== 'false';
      if (req.body.isFeatured !== undefined) updateData.isFeatured = req.body.isFeatured === 'true';
      if (req.body.isFlashSale !== undefined)
        updateData.isFlashSale = req.body.isFlashSale === 'true';
      if (req.body.isCombo !== undefined) updateData.isCombo = req.body.isCombo === 'true';

      console.log('Update data being sent to service:', updateData); // Debug log

      const result = await productService.updateProduct(value, updateData);

      if (!result) {
        res.status(httpStatus.NOT_FOUND).json({
          success: false,
          message: 'Product not found after update',
        });
        return;
      }

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Product updated successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Product update error:', error);

      let errorMessage = 'Failed to update product';
      if (error.message.includes('SKU')) {
        errorMessage = error.message;
      } else if (error.message.includes('validation failed')) {
        errorMessage = 'Product validation failed. Please check your data.';
      } else if (error.message.includes('duplicate')) {
        errorMessage = 'A product with this slug or SKU already exists';
      }

      res.status(400).json({
        success: false,
        message: errorMessage,
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      });
    }
  };

  /**
   * Delete product
   */
  deleteProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { value } = req.params;
      const product = await productService.getProductByIdOrSlug(value);

      if (!product) {
        return this.sendErrorResponse(res, httpStatus.NOT_FOUND, 'Product not found');
      }

      await productService.deleteProduct(value);

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Product deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get featured products
   */
  getFeaturedProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { limit = '10' } = req.query;
      const result = await productService.getFeaturedProducts(parseInt(limit as string));

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Featured products retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get products by category
   */
  getProductsByCategory = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { category, subCategory } = req.params;
      const result = await productService.getProductsByCategory(category, subCategory);

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Category products retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update product stock
   */
  updateStock = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { sku } = req.params;
      const { quantity } = req.body;

      if (typeof quantity !== 'number') {
        return this.sendErrorResponse(res, httpStatus.BAD_REQUEST, 'Quantity must be a number');
      }

      const success = await productService.updateStock(sku, quantity);

      if (!success) {
        return this.sendErrorResponse(
          res,
          httpStatus.NOT_FOUND,
          'Product with specified SKU not found',
        );
      }

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Stock updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get low stock products
   */
  getLowStockProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { threshold = '10' } = req.query;
      const result = await productService.getLowStockProducts(parseInt(threshold as string));

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Low stock products retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get product by SKU
   */
  getProductBySku = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { sku } = req.params;
      const result = await productService.getProductBySku(sku);

      if (!result) {
        return this.sendErrorResponse(
          res,
          httpStatus.NOT_FOUND,
          'Product with specified SKU not found',
        );
      }

      res.status(httpStatus.OK).json({
        success: true,
        message: 'Product retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Utility method for error responses
   */
  private sendErrorResponse(res: Response, status: number, message: string): void {
    res.status(status).json({
      success: false,
      message,
    });
  }
}

export const productController = new ProductController();
