const express = require('express');
const ctrl = require('../controllers/uploadController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/status', ctrl.getUploadStatus);
router.get('/imagekit-auth', ctrl.getImageKitAuth);
router.post('/image', upload.single('file'), ctrl.uploadImage);
router.delete('/:fileId', ctrl.deleteImage);

module.exports = router;
