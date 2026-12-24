const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB

// Strictly memoryStorage — uploaded images are NEVER saved to local server disk.
// Buffers are validated and forwarded directly to ImageKit.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError('Unsupported file type. Only JPG, PNG, WebP, and SVG images are allowed.', 400, 'INVALID_FILE_TYPE')
      );
    }
    cb(null, true);
  },
});

module.exports = { upload, ALLOWED_MIME_TYPES, MAX_FILE_SIZE };
