const express = require('express');
const ctrl = require('../controllers/analyticsController');
const { authenticate, requireBusiness } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/overview', ctrl.getDashboardOverview);
router.get('/detailed', ctrl.getDetailedAnalytics);

module.exports = router;
