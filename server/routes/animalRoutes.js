const express = require('express');

const animalService = require('../services/animalService');
const { authenticate, requireAdmin } = require('../middleware/auth');
const {
  validateAnimalList,
  validateAnimalId,
  validateAnimalReport,
  validateAnimalAudit
} = require('../middleware/validate');

const router = express.Router();

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

router.get('/', validateAnimalList, asyncHandler(async (req, res) => {
  const data = await animalService.listAnimals(req.query);
  res.success(data);
}));

router.post('/report', authenticate, validateAnimalReport, asyncHandler(async (req, res) => {
  const forceFromQuery = String(req.query.force || '').toLowerCase() === 'true';
  const data = await animalService.reportAnimal(
    { ...req.body, force: req.body.force || forceFromQuery },
    req.user.id
  );
  res.success(data);
}));

router.get('/:id', validateAnimalId, asyncHandler(async (req, res) => {
  const data = await animalService.getAnimalDetail(req.params.id);
  res.success(data);
}));

router.patch(
  '/:id/audit',
  authenticate,
  requireAdmin,
  validateAnimalAudit,
  asyncHandler(async (req, res) => {
    const data = await animalService.auditAnimal(req.params.id, req.body);
    res.success(data);
  })
);

router.patch(
  '/:id/release',
  authenticate,
  requireAdmin,
  validateAnimalId,
  asyncHandler(async (req, res) => {
    const data = await animalService.releaseAnimal(req.params.id);
    res.success(data);
  })
);

module.exports = router;