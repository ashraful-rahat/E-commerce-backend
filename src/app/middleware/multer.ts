import { v2 as cloudinary } from 'cloudinary';
import { Request } from 'express';
import multer, { FileFilterCallback } from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

// Create Cloudinary storage
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 800, height: 800, crop: 'limit' }],
    public_id: (req: Request, file: Express.Multer.File) => {
      const timestamp = Date.now();
      const random = Math.round(Math.random() * 1e9);
      return `product_${timestamp}_${random}`;
    },
  } as any,
}) as multer.StorageEngine;

// File type filter
const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

// Main multer instance
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// Product-specific upload (শুধু images array এর জন্য)
export const uploadProductImages = upload.array('images', 10);

// General purpose uploads
export const uploadSingleImage = upload.single('image');
export const uploadMultipleImages = upload.array('images', 10);

export default upload;
