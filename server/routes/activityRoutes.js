const express = require('express');

const activityService = require('../services/activityService');
const {
  authenticate,
  requireConsumptionPermission
} = require('../middleware/auth');
const {
  validateActivityList,
  validateActivityCreate
} = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.get('/', validateActivityList, asyncHandler(async (req, res) => {
  const data = await activityService.listActivities(req.query);
  res.success(data);
}));

router.post(
  '/',
  authenticate,
  validateActivityCreate,
  requireConsumptionPermission,
  asyncHandler(async (req, res) => {
    const data = await activityService.createActivity(req.body, req.user.id);
    res.success(data);
  })
);

module.exports = router;