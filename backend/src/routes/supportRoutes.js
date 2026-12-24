const express = require('express');
const ctrl = require('../controllers/supportController');
const { authenticate, requireBusiness } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createSupportTicketSchema, ticketReplySchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, requireBusiness);
router.get('/', ctrl.listMyTickets);
router.post('/', validate(createSupportTicketSchema), ctrl.createMyTicket);
router.post('/:id/reply', validate(ticketReplySchema), ctrl.replyMyTicket);

module.exports = router;
