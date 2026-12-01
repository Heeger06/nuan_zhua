const express = require('express');

const statisticsService = require('../services/statisticsService');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.get('/', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const data = await statisticsService.getStatistics();
  res.success(data);
}));

module.exports = router;