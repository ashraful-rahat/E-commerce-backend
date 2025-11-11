import express from 'express';
import { productController } from '../controller/product.controller';
import { uploadProductImages } from '../middleware/multer';

const router = express.Router();

// Protected admin routes (commented for now, uncomment when ready)
router.post(
  '/',
  // authenticate(['admin']),
  uploadProductImages,
  productController.createProduct,
);

router.patch(
  '/:value',
  // authenticate(['admin']),
  uploadProductImages,
  productController.updateProduct,
);

router.delete(
  '/:value',
  // authenticate(['admin']),
  productController.deleteProduct,
);

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:value', productController.getSingleProduct);
router.get('/featured/products', productController.getFeaturedProducts);
router.get('/category/:category', productController.getProductsByCategory);
router.get('/category/:category/:subCategory', productController.getProductsByCategory);

export const productRoutes = router;
