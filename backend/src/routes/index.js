// Mounts every API router. Guarded groups get the CSRF header check and the session lookup first.
const { Router } = require('express');
const { csrf, attachUser } = require('../middleware/auth');
const { wrap } = require('../utils/response');
const { health } = require('../controllers/authController');

const router = Router();
const GUARDED = /^\/(auth|cc|admin|ai|events)(?=\/|$)/; // lookahead: Express must not consume the slash after the prefix
router.use(GUARDED, csrf);
router.use(GUARDED, attachUser);

router.get('/health', wrap(health));
router.use('/auth', require('./authRoutes'));
router.use('/cc', require('./ccRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/ai', require('./aiRoutes'));
router.use('/events', require('./eventRoutes'));

module.exports = router;