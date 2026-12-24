const express = require('express');
const ctrl = require('../controllers/qrController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createQrSchema, updateQrSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/', ctrl.listQrCodes);
router.post('/', validate(createQrSchema), ctrl.createQrCode);
router.patch('/:id', validate(updateQrSchema), ctrl.updateQrCode);
router.delete('/:id', ctrl.deleteQrCode);

module.exports = router;
