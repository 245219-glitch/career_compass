// /api/admin/*  (administrators only: requireAdmin runs on the server for every route)
const { Router } = require('express');
const { wrap } = require('../utils/response');
const { limit, byUser } = require('../middleware/rateLimit');
const { requireAdmin } = require('../middleware/auth');
const c = require('../controllers/adminController');

const router = Router();
router.use(requireAdmin, limit('admin', 200, 60e3, byUser));

router.get('/stats', wrap(c.stats));

router.get('/users', wrap(c.listUsers));            // ?page=&limit=&sortBy=&order=&q=
router.post('/users', wrap(c.createUser));
router.get('/users/:id', wrap(c.getUser));
router.put('/users/:id', wrap(c.updateUser));
router.delete('/users/:id/data', wrap(c.clearUserData));
router.delete('/users/:id', wrap(c.deleteUser));

router.get('/careers', wrap(c.listCareers));        // ?page=&limit=&sortBy=&order=&q=
router.post('/careers', wrap(c.createCareer));
router.put('/careers/:id', wrap(c.updateCareer));
router.delete('/careers/:id', wrap(c.deleteCareer));

router.get('/questions', wrap(c.listQuestions));    // ?page=&limit=&sortBy=&order=&q=
router.post('/questions', wrap(c.createQuestion));
router.delete('/questions/:id', wrap(c.deleteQuestion));

router.get('/mentor-requests', wrap(c.listMentorRequests)); // ?page=&limit=&sortBy=&order=&status=
router.put('/mentor-requests/:id', wrap(c.updateMentorRequest));

router.get('/portfolios', wrap(c.listPortfolios));
router.delete('/portfolios/:slug', wrap(c.deletePortfolio));

router.get('/log', wrap(c.listLog));                // ?page=&limit=&sortBy=&order=

module.exports = router;
