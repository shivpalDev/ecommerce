const express = require('express');
const { getAnalytics } = require('../controllers/admin.controller');
const authenticate = require('../middleware/auth.middleware');
const requireAdmin = require('../middleware/admin.middleware');

const router = express.Router();

router.use(authenticate, requireAdmin);
router.get('/analytics', getAnalytics);

module.exports = router;
