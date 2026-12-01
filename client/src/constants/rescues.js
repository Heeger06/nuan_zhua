import { ANIMAL_STATUS } from './animals';

export const RESCUE_STAGE = Object.freeze({
  FOUND: '\u53d1\u73b0\u767b\u8bb0',
  MEDICAL_CHECK: '\u9001\u533b\u68c0\u67e5',
  SURGERY: '\u624b\u672f\u6cbb\u7597',
  POST_OPERATIVE: '\u672f\u540e\u5eb7\u590d',
  ADOPTABLE: '\u53ef\u9886\u517b'
});

export const RESCUE_STAGE_OPTIONS = Object.freeze(Object.values(RESCUE_STAGE));

const NORMAL_RESCUE_STAGES = Object.freeze([
  RESCUE_STAGE.FOUND,
  RESCUE_STAGE.MEDICAL_CHECK,
  RESCUE_STAGE.SURGERY,
  RESCUE_STAGE.POST_OPERATIVE
]);

const ALL_RESCUE_STAGES = Object.freeze([
  ...NORMAL_RESCUE_STAGES,
  RESCUE_STAGE.ADOPTABLE
]);

const AVAILABLE_STAGES_BY_ANIMAL_STATUS = Object.freeze({
  [ANIMAL_STATUS.PENDING_AUDIT]: Object.freeze([]),
  [ANIMAL_STATUS.PENDING_RESCUE]: NORMAL_RESCUE_STAGES,
  [ANIMAL_STATUS.TREATING]: ALL_RESCUE_STAGES,
  [ANIMAL_STATUS.ADOPTABLE]: Object.freeze([RESCUE_STAGE.FOUND]),
  [ANIMAL_STATUS.ADOPTED]: Object.freeze([]),
  [ANIMAL_STATUS.REJECTED]: Object.freeze([]),
  [ANIMAL_STATUS.RELEASED]: Object.freeze([])
});

export const getAvailableRescueStages = (animalStatus) => {
  return AVAILABLE_STAGES_BY_ANIMAL_STATUS[animalStatus] || Object.freeze([]);
};