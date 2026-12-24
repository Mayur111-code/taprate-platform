const express = require('express');
const ctrl = require('../controllers/serviceController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createServiceSchema, updateServiceSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/', ctrl.listServices);
router.post('/', validate(createServiceSchema), ctrl.createService);
router.patch('/:id', validate(updateServiceSchema), ctrl.updateService);
router.delete('/:id', ctrl.deleteService);

module.exports = router;
