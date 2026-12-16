// /api/ai/*  (logged-in users). Each user may make 30 AI requests per 10 minutes (answers are cached, so repeats are free).
const { Router } = require('express');
const { wrap } = require('../utils/response');
const { limit, byUser } = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/aiController');

const router = Router();
router.use(requireAuth);
router.get('/status', c.status);
router.use(limit('ai', 30, 600e3, byUser, 'You have used many AI requests. Please wait a few minutes.'));
router.post('/skills', wrap(c.skills));
router.post('/market', wrap(c.market));
router.post('/market-overview', wrap(c.marketOverview));
router.post('/roadmap', wrap(c.roadmap));
router.post('/cv', wrap(c.cv));

module.exports = router;
