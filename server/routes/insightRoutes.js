const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const { getWeeklyInsight } = require('../controllers/insightController');

router.use(protect);

// GET /api/insights/weekly           -> cached insight if one exists for this week
// GET /api/insights/weekly?refresh=true -> force regeneration, bypassing cache
router.get('/weekly', getWeeklyInsight);

module.exports = router;
