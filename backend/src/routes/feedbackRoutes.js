const express = require('express');
const ctrl = require('../controllers/feedbackController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateFeedbackStatusSchema, addFeedbackNoteSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/', ctrl.listFeedback);
router.patch('/:id/status', validate(updateFeedbackStatusSchema), ctrl.updateFeedbackStatus);
router.post('/:id/notes', validate(addFeedbackNoteSchema), ctrl.addFeedbackNote);
router.delete('/:id', ctrl.deleteFeedback);

module.exports = router;
