const express = require('express');
const ctrl = require('../controllers/publicController');
const supportCtrl = require('../controllers/supportController');
const validate = require('../middleware/validate');
const { feedbackLimiter, scanLimiter } = require('../middleware/rateLimiter');
const { submitFeedbackSchema, trackEventSchema, publicContactSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/plans', ctrl.listPublicPlans);
router.get('/showcase', ctrl.listShowcaseBusinesses);
router.get('/profiles/:slug', scanLimiter, ctrl.getPublicProfile);
router.get('/qr/:code', scanLimiter, ctrl.resolveQrCode);
router.post('/events', scanLimiter, validate(trackEventSchema), ctrl.trackPublicEvent);
router.post('/profiles/:slug/feedback', feedbackLimiter, validate(submitFeedbackSchema), ctrl.submitFeedback);
router.post('/contact', feedbackLimiter, validate(publicContactSchema), supportCtrl.submitPublicContact);

module.exports = router;
