const express = require('express');

const adoptionService = require('../services/adoptionService');
const { authenticate, requireAdmin } = require('../middleware/auth');
const {
  validateAdoptionCreate,
  validateAdoptionList,
  validateAdoptionAudit,
  validateAdoptionFollowUp
} = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.post('/', authenticate, validateAdoptionCreate, asyncHandler(async (req, res) => {
  const data = await adoptionService.createApplication(req.body, req.user.id);
  res.success(data);
}));

router.get('/', authenticate, validateAdoptionList, asyncHandler(async (req, res) => {
  const data = await adoptionService.listApplications(req.query, req.user);
  res.success(data);
}));

router.patch(
  '/:id/audit',
  authenticate,
  requireAdmin,
  validateAdoptionAudit,
  asyncHandler(async (req, res) => {
    const data = await adoptionService.auditApplication(req.params.id, req.body);
    res.success(data);
  })
);

router.patch(
  '/:id/follow-up',
  authenticate,
  requireAdmin,
  validateAdoptionFollowUp,
  asyncHandler(async (req, res) => {
    const data = await adoptionService.updateFollowUp(req.params.id, req.body);
    res.success(data);
  })
);

module.exports = router;