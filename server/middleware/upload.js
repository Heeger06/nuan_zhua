const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const MIME_EXTENSIONS = Object.freeze({
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
});

const ORIGINAL_EXTENSIONS = Object.freeze({
  'image/jpeg': new Set(['.jpg', '.jpeg']),
  'image/png': new Set(['.png']),
  'image/webp': new Set(['.webp'])
});

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const createFileTypeError = () => {
  const error = new Error('\u4ec5\u652f\u6301 JPG/PNG/WebP \u56fe\u7247');
  error.status = 400;
  return error;
};

const fileFilter = (req, file, callback) => {
  const mimeExtension = MIME_EXTENSIONS[file.mimetype];
  const originalExtension = path.extname(file.originalname || '').toLowerCase();
  const allowedExtensions = ORIGINAL_EXTENSIONS[file.mimetype];

  if (!mimeExtension || !allowedExtensions || !allowedExtensions.has(originalExtension)) {
    return callback(createFileTypeError());
  }

  return callback(null, true);
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, UPLOAD_DIR);
  },
  filename: (req, file, callback) => {
    const extension = MIME_EXTENSIONS[file.mimetype];
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

const uploadSingle = upload.single('file');

module.exports = {
  MAX_FILE_SIZE,
  UPLOAD_DIR,
  MIME_EXTENSIONS,
  fileFilter,
  upload,
  uploadSingle
};