import multer from 'multer';
import path from 'path';
import { Request } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

// Configure storage
const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: Function) => {
    cb(null, config.upload.dir);
  },
  filename: (req: Request, file: Express.Multer.File, cb: Function) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const filename = `avatar-${uniqueSuffix}${extension}`;
    cb(null, filename);
  }
});

// File filter function
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check file type
  if (config.upload.allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    logger.warn('Invalid file type uploaded', { 
      mimetype: file.mimetype, 
      originalname: file.originalname 
    });
    cb(new Error(`Invalid file type. Allowed types: ${config.upload.allowedTypes.join(', ')}`));
  }
};

// Configure multer
export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: config.upload.maxFileSize, // 5MB
    files: 1 // Only allow one file at a time
  }
});

// Avatar upload middleware
export const uploadAvatar = upload.single('avatar');

// Error handling middleware for file uploads
export const handleUploadError = (error: any, req: Request, res: any, next: any) => {
  if (error instanceof multer.MulterError) {
    logger.error('Multer error', { error: error.message, code: error.code });
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({
          success: false,
          message: 'File too large',
          errors: [`File size must not exceed ${config.upload.maxFileSize / 1024 / 1024}MB`]
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({
          success: false,
          message: 'Too many files',
          errors: ['Only one file is allowed']
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({
          success: false,
          message: 'Unexpected file field',
          errors: ['File must be uploaded in the "avatar" field']
        });
      default:
        return res.status(400).json({
          success: false,
          message: 'File upload error',
          errors: [error.message]
        });
    }
  }
  
  if (error.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file type',
      errors: [error.message]
    });
  }
  
  next(error);
};

// Validate uploaded file
export const validateUploadedFile = (req: Request, res: any, next: any) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded',
      errors: ['Avatar file is required']
    });
  }
  
  // Additional validation
  const file = req.file;
  
  // Check file size again (redundant but safe)
  if (file.size > config.upload.maxFileSize) {
    return res.status(400).json({
      success: false,
      message: 'File too large',
      errors: [`File size must not exceed ${config.upload.maxFileSize / 1024 / 1024}MB`]
    });
  }
  
  // Log successful upload
  logger.info('File uploaded successfully', {
    filename: file.filename,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size
  });
  
  next();
};
