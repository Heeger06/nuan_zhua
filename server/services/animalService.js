const animalDao = require('../dao/animalDao');
const rescueDao = require('../dao/rescueDao');

const ANIMAL_STATUS = Object.freeze({
  PENDING_AUDIT: '\u5f85\u5ba1\u6838',
  PENDING_RESCUE: '\u5f85\u6551\u52a9',
  TREATING: '\u6cbb\u7597\u4e2d',
  ADOPTABLE: '\u53ef\u9886\u517b',
  ADOPTED: '\u5df2\u9886\u517b',
  REJECTED: '\u5df2\u9a73\u56de',
  RELEASED: '\u5df2\u653e\u5f52'
});

const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;
const CODE_RETRY_LIMIT = 10;

const createServiceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getNextSequence = (latestCode) => {
  if (!latestCode) {
    return 1;
  }

  const matched = /^PZ-\d{4}-(\d+)$/.exec(latestCode);
  return matched ? Number(matched[1]) + 1 : 1;
};

const createReportedAnimal = async (animal) => {
  const year = String(new Date().getUTCFullYear());
  const prefix = `PZ-${year}-`;

  for (let attempt = 0; attempt < CODE_RETRY_LIMIT; attempt += 1) {
    const latestCode = await animalDao.findLatestCodeByPrefix(prefix);
    const sequence = getNextSequence(latestCode);
    const code = `${prefix}${String(sequence).padStart(3, '0')}`;

    try {
      return await animalDao.createAnimal({ ...animal, code });
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') {
        throw error;
      }
    }
  }

  throw createServiceError(409, '\u52a8\u7269\u7f16\u53f7\u751f\u6210\u51b2\u7a81\uff0c\u8bf7\u91cd\u8bd5');
};

const listAnimals = async (query) => {
  return animalDao.findPage(query);
};

const getAnimalDetail = async (id) => {
  const animal = await animalDao.findById(id);

  if (!animal) {
    throw createServiceError(404, '\u52a8\u7269\u6863\u6848\u4e0d\u5b58\u5728');
  }

  const rescues = await rescueDao.findByAnimalId(id);
  return { ...animal, rescues };
};

const reportAnimal = async (payload, reporterId) => {
  if (!payload.force) {
    const duplicate = await animalDao.findDuplicateReport({
      species: payload.species,
      foundLocation: payload.found_location,
      createdAfter: new Date(Date.now() - DUPLICATE_WINDOW_MS)
    });

    if (duplicate) {
      throw createServiceError(
        409,
        '\u7591\u4f3c\u91cd\u590d\u4e0a\u62a5\uff0c\u786e\u8ba4\u540e\u8bf7\u5e26 force=true \u91cd\u8bd5'
      );
    }
  }

  return createReportedAnimal({
    name: payload.name,
    species: payload.species,
    breed: payload.breed,
    gender: payload.gender,
    age_stage: payload.age_stage,
    color: payload.color,
    neutered: payload.neutered,
    vaccinated: payload.vaccinated,
    health_status: payload.health_status,
    care_level: payload.care_level,
    found_location: payload.found_location,
    description: payload.description,
    image_url: payload.image_url,
    status: ANIMAL_STATUS.PENDING_AUDIT,
    reporter_id: reporterId
  });
};

const auditAnimal = async (id, { action, targetStatus, reject_reason: rejectReason }) => {
  const nextStatus = action === 'approve'
    ? (targetStatus || ANIMAL_STATUS.PENDING_RESCUE)
    : ANIMAL_STATUS.REJECTED;

  const affectedRows = await animalDao.auditAnimal(
    id,
    nextStatus,
    action === 'reject' ? rejectReason : ''
  );

  if (affectedRows !== 1) {
    throw createServiceError(409, '\u4ec5\u5f85\u5ba1\u6838\u72b6\u6001\u53ef\u5ba1\u6838');
  }

  return { id, status: nextStatus };
};

const releaseAnimal = async (id) => {
  const affectedRows = await animalDao.releaseAnimal(id);

  if (affectedRows !== 1) {
    throw createServiceError(409, '\u4ec5\u53ef\u9886\u517b\u72b6\u6001\u53ef\u653e\u5f52');
  }

  return { id, status: ANIMAL_STATUS.RELEASED };
};

module.exports = {
  ANIMAL_STATUS,
  DUPLICATE_WINDOW_MS,
  CODE_RETRY_LIMIT,
  listAnimals,
  getAnimalDetail,
  reportAnimal,
  auditAnimal,
  releaseAnimal
};