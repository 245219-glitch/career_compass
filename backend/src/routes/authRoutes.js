// /api/auth/*  (the log-in route takes a `portal`: student or admin)
const { Router } = require('express');
const { wrap } = require('../utils/response');
const { limit, byUser } = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/authController');
const x = require('../controllers/authxController');

const router = Router();
router.post('/login', limit('login-ip', 30, 10 * 60e3, undefined, 'Too many login attempts from this device. Please wait a few minutes.'), wrap(c.login));
router.post('/signup', limit('signup-ip', 10, 3600e3, undefined, 'Too many sign-ups from this device. Try again later.'), wrap(c.signup));
router.get('/me', c.me);
router.post('/logout', wrap(c.logout));
router.post('/password', requireAuth, limit('password', 5, 15 * 60e3, byUser, 'Too many password changes. Try again later.'), wrap(c.changePassword));
router.put('/profile', requireAuth, limit('profile', 20, 600e3, byUser), wrap(c.updateProfile));
router.delete('/account', requireAuth, limit('delete-account', 3, 3600e3, byUser), wrap(c.deleteAccount));

// email verification, password reset, OAuth
router.post('/verify/send', requireAuth, limit('verify-send', 3, 3600e3, byUser, 'Too many verification emails. Try again later.'), wrap(x.sendVerificationEmail));
router.get('/verify', wrap(x.verifyEmail));
router.post('/forgot', limit('forgot-ip', 5, 3600e3), wrap(x.forgotPassword));
router.post('/reset', limit('reset-ip', 10, 3600e3), wrap(x.resetPassword));
router.get('/providers', x.providers);
router.get('/oauth/:p/start', limit('oauth', 30, 600e3), x.oauthStart);
router.get('/oauth/:p/callback', wrap(x.oauthCallback));

module.exports = router;
