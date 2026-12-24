const imagekit = require('../config/imagekit');
const AppError = require('../utils/AppError');

const ALLOWED_CATEGORIES = new Set(['logos', 'covers', 'services', 'media']);

async function getUploadStatus(req, res) {
  res.json({
    success: true,
    data: {
      provider: 'imagekit',
      configured: imagekit.isConfigured(),
      maxFileSizeBytes: 4 * 1024 * 1024,
      allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    },
  });
}

async function getImageKitAuth(req, res, next) {
  try {
    if (!imagekit.isConfigured()) {
      throw new AppError(
        'ImageKit credentials are not configured on the server. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in backend/.env.',
        503,
        'IMAGEKIT_NOT_CONFIGURED'
      );
    }
    const authParams = imagekit.getAuthenticationParameters();
    res.json({
      success: true,
      data: {
        ...authParams,
        publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
        folder: `/vistar/${req.businessId}`,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please attach an image file to upload.', 400, 'FILE_REQUIRED');
    }

    if (!imagekit.isConfigured()) {
      throw new AppError(
        'ImageKit is not configured yet. Uploaded files are never stored on local server disk. Please configure ImageKit environment variables or paste an existing HTTPS image URL.',
        503,
        'IMAGEKIT_NOT_CONFIGURED'
      );
    }

    const rawCat = String(req.body.category || 'media').toLowerCase();
    const category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'media';
    const safeName = (req.file.originalname || 'image')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 60);

    const folder = `/vistar/${req.businessId}/${category}`;

    const uploaded = await imagekit.uploadBuffer({
      buffer: req.file.buffer,
      fileName: safeName,
      folder,
      tags: ['vistar', category, String(req.businessId)],
    });

    res.status(201).json({
      success: true,
      message: 'Image uploaded to ImageKit.',
      data: uploaded,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteImage(req, res, next) {
  try {
    const fileId = String(req.params.fileId || '').trim();
    if (!fileId) {
      throw new AppError('File ID is required.', 400, 'FILE_ID_REQUIRED');
    }
    const result = await imagekit.deleteFile(fileId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { getUploadStatus, getImageKitAuth, uploadImage, deleteImage };
