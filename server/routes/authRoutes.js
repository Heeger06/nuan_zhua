const express = require('express');

const userService = require('../services/userService');
const { authenticate } = require('../middleware/auth');
const {
  validateRegister,
  validateLogin
} = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.post('/register', validateRegister, asyncHandler(async (req, res) => {
  const data = await userService.register(req.body);
  res.success(data);
}));

router.post('/login', validateLogin, asyncHandler(async (req, res) => {
  const data = await userService.login(req.body);
  res.success(data);
}));

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const data = await userService.getProfile(req.user.id);
  res.success(data);
}));

module.exports = router;