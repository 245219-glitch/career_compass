// /api/events  (logged-in users)
const { Router } = require('express');
const { limit, byUser } = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');
const { stream } = require('../controllers/eventController');

const router = Router();
router.get('/', requireAuth, limit('events', 30, 60e3, byUser), stream);

module.exports = router;