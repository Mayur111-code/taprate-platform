const express = require('express');
const ctrl = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  adminUpdateBusinessSchema,
  adminAssignPlanSchema,
  adminPlanSchema,
  ticketReplySchema,
} = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireRole('super_admin'));

router.get('/overview', ctrl.getOverview);
router.get('/businesses', ctrl.listBusinesses);
router.get('/businesses/:id', ctrl.getBusinessDetail);
router.patch('/businesses/:id', validate(adminUpdateBusinessSchema), ctrl.updateBusinessStatus);
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/status', ctrl.toggleUserStatus);
router.get('/subscriptions', ctrl.listSubscriptions);
router.post('/subscriptions/:businessId/assign', validate(adminAssignPlanSchema), ctrl.assignPlanToBusiness);
router.get('/plans', ctrl.listPlans);
router.post('/plans', validate(adminPlanSchema), ctrl.createPlan);
router.patch('/plans/:id', validate(adminPlanSchema.partial()), ctrl.updatePlan);
router.get('/revenue', ctrl.getRevenue);
router.get('/analytics', ctrl.getPlatformAnalytics);
router.get('/support', ctrl.listSupportTickets);
router.post('/support/:id/reply', validate(ticketReplySchema), ctrl.replySupportTicket);
router.get('/settings', ctrl.getPlatformSettings);

module.exports = router;
