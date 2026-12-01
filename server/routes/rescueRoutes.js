const express = require('express');

const rescueService = require('../services/rescueService');
const { ROLES, authenticate, authorize } = require('../middleware/auth');
const {
  validateRescueAnimalId,
  validateRescueCreate
} = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.get('/:animalId', validateRescueAnimalId, asyncHandler(async (req, res) => {
  const data = await rescueService.listRescues(req.params.animalId);
  res.success(data);
}));

router.post(
  '/',
  authenticate,
  authorize(ROLES.VOLUNTEER, ROLES.ADMIN),
  validateRescueCreate,
  asyncHandler(async (req, res) => {
    const data = await rescueService.createRescue(req.body, req.user.id);
    res.success(data);
  })
);

module.exports = router;