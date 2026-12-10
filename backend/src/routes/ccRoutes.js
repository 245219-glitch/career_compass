// /api/cc/*  (logged-in students and administrators)
const { Router } = require('express');
const { wrap } = require('../utils/response');
const { limit, byUser } = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/ccController');

const router = Router();
router.use(requireAuth);
router.get('/catalog', wrap(c.catalog));
router.get('/state', wrap(c.getState));
router.put('/state', limit('cc-state', 120, 60e3, byUser), wrap(c.saveState));
router.get('/mentor-requests', wrap(c.myMentorRequests));
router.post('/mentor-requests', limit('mentor-req', 20, 3600e3, byUser), wrap(c.requestMentor));
router.get('/github', limit('cc-github', 30, 600e3, byUser), wrap(c.github));
router.post('/linkedin/preview', limit('cc-linkedin', 20, 600e3, byUser), wrap(c.linkedinPreview));

module.exports = router;
