import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { config } from '../config/index.js';

// Ensure uploads directory exists
if (!fs.existsSync(config.uploadsDir)) {
  fs.mkdirSync(config.uploadsDir, { recursive: true });
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate safe random filename with verified extension based on sanitized MIME
    const ext = MIME_TO_EXT[file.mimetype] || '.png';
    const field = (file.fieldname || 'upload').replace(/[^a-zA-Z0-9_-]/g, '');
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    cb(null, `${field}-${uniqueId}${ext}`);
  }
});

const imageFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allow safe raster images only; block SVGs (stored XSS risk) and executable extensions
  if (MIME_TO_EXT[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Solo se admiten imágenes seguras en formato JPG, PNG, WebP o GIF.'));
  }
};

export const uploadImage = multer({
  storage,
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1
  },
  fileFilter: imageFileFilter
});
