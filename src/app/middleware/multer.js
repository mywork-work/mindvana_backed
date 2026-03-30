// helpars/fileUploader.js

import multer from "multer";
import path from "path";
import fs from "fs";
import httpStatus from "http-status";
import ApiError from "../../errors/ApiErrors.js";

// Ensure upload directory exists
const uploadPath = "public/uploads";
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

// Multer instance
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 5MB
  },
});

// ✅ Single image upload
export const uploadSingleImage = (fieldName) => (req, res, next) => {
  const uploadMiddleware = upload.single(fieldName);

  uploadMiddleware(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new ApiError(
            httpStatus.BAD_REQUEST,
            "File size too large. Maximum allowed size is 5MB."
          )
        );
      }
      return next(new ApiError(httpStatus.BAD_REQUEST, err.message));
    }

    if (err) {
      return next(err);
    }

    next();
  });
};

// ✅ Multiple files upload (FOR CHAT)
export const uploadMultipleImages = (fieldName, maxCount = 5) => {
  return (req, res, next) => {
    const uploadMiddleware = upload.array(fieldName, maxCount);

    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            new ApiError(
              httpStatus.BAD_REQUEST,
              "File size too large. Maximum allowed size is 5MB."
            )
          );
        }
        return next(new ApiError(httpStatus.BAD_REQUEST, err.message));
      }

      if (err) {
        return next(err);
      }

      next();
    });
  };
};
