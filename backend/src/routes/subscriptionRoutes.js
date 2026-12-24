const express = require('express');
const ctrl = require('../controllers/subscriptionController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createOrderSchema, verifyPaymentSchema } = require('../validators/schemas');

const router = express.Router();

// Razorpay server webhook (signature verified)
router.post('/webhook/razorpay', ctrl.razorpayWebhook);

router.use(authenticate, requireBusiness);
router.get('/me', ctrl.getMySubscription);
router.post('/create-order', validate(createOrderSchema), ctrl.createCheckoutOrder);
router.post('/verify-payment', validate(verifyPaymentSchema), ctrl.verifyCheckoutPayment);
router.post('/cancel', ctrl.cancelAtPeriodEnd);

module.exports = router;
