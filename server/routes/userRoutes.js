const express = require('express');

const userService = require('../services/userService');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validateRoleChange } = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.patch(
  '/:id/role',
  authenticate,
  requireAdmin,
  validateRoleChange,
  asyncHandler(async (req, res) => {
    const data = await userService.changeRole(req.params.id, req.body.role);
    res.success(data);
  })
);

module.exports = router;