const express = require('express');
const ctrl = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', ctrl.listNotifications);
router.patch('/:id/read', ctrl.markRead);

module.exports = router;
