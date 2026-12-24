const express = require('express');
const ctrl = require('../controllers/businessController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateBusinessSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/me', ctrl.getMyBusiness);
router.patch('/me', validate(updateBusinessSchema), ctrl.updateMyBusiness);
router.get('/check-slug', ctrl.checkSlugAvailability);

module.exports = router;
