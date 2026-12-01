const Joi = require('joi');

const { ROLES } = require('./auth');
const { ERROR_CODES } = require('./response');
const { RESCUE_STAGES } = require('../rules/rescueRules');

const VALIDATION_MESSAGE = '\u53c2\u6570\u6821\u9a8c\u5931\u8d25';
const VALIDATION_OPTIONS = Object.freeze({
  abortEarly: false,
  convert: true,
  stripUnknown: true
});

const ANIMAL_STATUS_VALUES = [
  '\u5f85\u5ba1\u6838',
  '\u5f85\u6551\u52a9',
  '\u6cbb\u7597\u4e2d',
  '\u53ef\u9886\u517b',
  '\u5df2\u9886\u517b',
  '\u5df2\u9a73\u56de',
  '\u5df2\u653e\u5f52'
];
const SPECIES_VALUES = ['\u732b', '\u72d7', '\u5176\u4ed6'];
const CARE_LEVEL_VALUES = ['\u8f7b\u677e', '\u9002\u4e2d', '\u8f83\u9ad8'];
const GENDER_VALUES = ['\u516c', '\u6bcd', '\u672a\u77e5'];
const AGE_STAGE_VALUES = ['\u5e7c\u5e74', '\u6210\u5e74', '\u8001\u5e74'];

const registerBodySchema = Joi.object({
  username: Joi.string().trim().min(1).max(50).required(),
  password: Joi.string().min(6).required(),
  nickname: Joi.string().trim().max(50).allow('').default(''),
  phone: Joi.string().trim().max(20).allow('').default('')
});

const loginBodySchema = Joi.object({
  username: Joi.string().trim().min(1).max(50).required(),
  password: Joi.string().min(1).required()
});

const idParamsSchema = Joi.object({
  id: Joi.number().integer().positive().max(Number.MAX_SAFE_INTEGER).required()
});

const roleBodySchema = Joi.object({
  role: Joi.string().valid(...Object.values(ROLES)).required()
});

const animalListQuerySchema = Joi.object({
  status: Joi.string().valid(...ANIMAL_STATUS_VALUES).optional(),
  species: Joi.string().valid(...SPECIES_VALUES).optional(),
  keyword: Joi.string().trim().max(100).allow('').optional(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(50).default(10)
});

const animalReportBodySchema = Joi.object({
  name: Joi.string().trim().min(1).max(50).required(),
  species: Joi.string().valid(...SPECIES_VALUES).required(),
  breed: Joi.string().trim().max(50).allow('').default('\u4e2d\u534e\u7530\u56ed'),
  gender: Joi.string().valid(...GENDER_VALUES).default('\u672a\u77e5'),
  age_stage: Joi.string().valid(...AGE_STAGE_VALUES).default('\u6210\u5e74'),
  color: Joi.string().trim().max(30).allow('').default(''),
  neutered: Joi.boolean().default(false),
  vaccinated: Joi.boolean().default(false),
  health_status: Joi.string().trim().max(50).allow('').default('\u826f\u597d'),
  care_level: Joi.string().valid(...CARE_LEVEL_VALUES).default('\u9002\u4e2d'),
  found_location: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().max(65535).allow('').default(''),
  image_url: Joi.string().trim().max(255).allow('').default(''),
  force: Joi.boolean().default(false)
});

const animalAuditBodySchema = Joi.object({
  action: Joi.string().valid('approve', 'reject').required(),
  targetStatus: Joi.string()
    .valid('\u5f85\u6551\u52a9', '\u53ef\u9886\u517b')
    .when('action', {
      is: 'approve',
      then: Joi.string().valid('\u5f85\u6551\u52a9', '\u53ef\u9886\u517b').default('\u5f85\u6551\u52a9'),
      otherwise: Joi.forbidden()
    }),
  reject_reason: Joi.when('action', {
    is: 'reject',
    then: Joi.string().trim().min(1).max(255).required(),
    otherwise: Joi.forbidden()
  })
});

const rescueAnimalIdParamsSchema = Joi.object({
  animalId: Joi.number().integer().positive().max(Number.MAX_SAFE_INTEGER).required()
});

const rescueCreateBodySchema = Joi.object({
  animal_id: Joi.number().integer().positive().max(Number.MAX_SAFE_INTEGER).required(),
  stage: Joi.string().valid(...RESCUE_STAGES).required(),
  content: Joi.string().trim().min(1).max(65535).required(),
  cost: Joi.number().min(0).max(99999999.99).precision(2).default(0),
  handler_name: Joi.string().trim().max(50).allow('').default('\u5fd7\u613f\u8005')
});

const ADOPTION_AUDIT_STATUS_VALUES = [
  '\u5f85\u5ba1\u6838',
  '\u5df2\u901a\u8fc7',
  '\u5df2\u9a73\u56de'
];
const FOLLOW_UP_STATUS_VALUES = [
  '\u5f85\u56de\u8bbf',
  '\u5df2\u56de\u8bbf',
  '\u5f02\u5e38'
];
const HOUSING_TYPE_VALUES = [
  '\u81ea\u6709\u4f4f\u623f',
  '\u6574\u79df\u5408\u79df',
  '\u5bbf\u820d\u9650\u5236'
];
const PET_EXPERIENCE_VALUES = [
  '\u65e0\u7ecf\u9a8c',
  '\u6709\u7ecf\u9a8c',
  '\u8d44\u6df1\u517b\u5ba0'
];

const adoptionCreateBodySchema = Joi.object({
  animal_id: Joi.number().integer().positive().max(Number.MAX_SAFE_INTEGER).required(),
  applicant_name: Joi.string().trim().min(1).max(50).required(),
  contact: Joi.string().trim().min(1).max(50).required(),
  housing_type: Joi.string().valid(...HOUSING_TYPE_VALUES).required(),
  pet_experience: Joi.string().valid(...PET_EXPERIENCE_VALUES).required(),
  daily_hours: Joi.number().integer().min(0).max(24).required()
});

const adoptionListQuerySchema = Joi.object({
  audit_status: Joi.string().valid(...ADOPTION_AUDIT_STATUS_VALUES).optional(),
  animal_id: Joi.number().integer().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  follow_up_status: Joi.string().valid(...FOLLOW_UP_STATUS_VALUES).optional(),
  sort: Joi.string().valid('match_score', 'created_at').optional(),
  order: Joi.string().valid('asc', 'desc').optional(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(50).default(10)
});

const adoptionAuditBodySchema = Joi.object({
  action: Joi.string().valid('approve', 'reject').required(),
  audit_remark: Joi.string().trim().max(255).allow('').default(''),
  follow_up_at: Joi.date().iso().optional()
});

const adoptionFollowUpBodySchema = Joi.object({
  follow_up_status: Joi.string().valid(...FOLLOW_UP_STATUS_VALUES).optional(),
  follow_up_at: Joi.date().iso().optional(),
  follow_up_remark: Joi.string().trim().max(255).allow('').optional()
}).min(1);
const ACTIVITY_RECORD_TYPE_VALUES = ['\u5fd7\u613f', '\u7269\u8d44'];
const ACTIVITY_FLOW_TYPE_VALUES = ['\u62a5\u540d', '\u6350\u8d60', '\u6d88\u8017'];

const activityListQuerySchema = Joi.object({
  record_type: Joi.string().valid(...ACTIVITY_RECORD_TYPE_VALUES).optional(),
  flow_type: Joi.string().valid(...ACTIVITY_FLOW_TYPE_VALUES).optional(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(50).default(10)
});

const activityCreateBodySchema = Joi.object({
  record_type: Joi.string().valid(...ACTIVITY_RECORD_TYPE_VALUES).required(),
  title: Joi.string().trim().min(1).max(100).required(),
  participant_or_donor: Joi.string().trim().min(1).max(60).required(),
  contact: Joi.string().trim().max(50).allow('').default(''),
  quantity: Joi.number().integer().min(1).max(2147483647).default(1),
  flow_type: Joi.string().valid(...ACTIVITY_FLOW_TYPE_VALUES).required(),
  remark: Joi.string().trim().max(255).allow('').default('')
});
const validateRequest = (schemas) => {
  return (req, res, next) => {
    for (const [property, schema] of Object.entries(schemas)) {
      const { value, error } = schema.validate(req[property], VALIDATION_OPTIONS);

      if (error) {
        return res.fail(400, ERROR_CODES[400], VALIDATION_MESSAGE);
      }

      req[property] = value;
    }

    return next();
  };
};

const validateRegister = validateRequest({ body: registerBodySchema });
const validateLogin = validateRequest({ body: loginBodySchema });
const validateRoleChange = validateRequest({
  params: idParamsSchema,
  body: roleBodySchema
});
const validateAnimalList = validateRequest({ query: animalListQuerySchema });
const validateAnimalId = validateRequest({ params: idParamsSchema });
const validateAnimalReport = validateRequest({ body: animalReportBodySchema });
const validateAnimalAudit = validateRequest({
  params: idParamsSchema,
  body: animalAuditBodySchema
});
const validateRescueAnimalId = validateRequest({ params: rescueAnimalIdParamsSchema });
const validateRescueCreate = validateRequest({ body: rescueCreateBodySchema });
const validateAdoptionCreate = validateRequest({ body: adoptionCreateBodySchema });
const validateAdoptionList = validateRequest({ query: adoptionListQuerySchema });
const validateAdoptionId = validateRequest({ params: idParamsSchema });
const validateAdoptionAudit = validateRequest({
  params: idParamsSchema,
  body: adoptionAuditBodySchema
});
const validateAdoptionFollowUp = validateRequest({
  params: idParamsSchema,
  body: adoptionFollowUpBodySchema
});

const validateActivityList = validateRequest({ query: activityListQuerySchema });
const validateActivityCreate = validateRequest({ body: activityCreateBodySchema });
module.exports = {
  validateRegister,
  validateLogin,
  validateRoleChange,
  validateAnimalList,
  validateAnimalId,
  validateAnimalReport,
  validateAnimalAudit,
  validateRescueAnimalId,
  validateRescueCreate,
  validateAdoptionCreate,
  validateAdoptionList,
  validateAdoptionId,
  validateAdoptionAudit,
  validateAdoptionFollowUp,
  validateActivityList,
  validateActivityCreate
};