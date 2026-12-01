export const ANIMAL_STATUS = Object.freeze({
  PENDING_AUDIT: '\u5f85\u5ba1\u6838',
  PENDING_RESCUE: '\u5f85\u6551\u52a9',
  TREATING: '\u6cbb\u7597\u4e2d',
  ADOPTABLE: '\u53ef\u9886\u517b',
  ADOPTED: '\u5df2\u9886\u517b',
  REJECTED: '\u5df2\u9a73\u56de',
  RELEASED: '\u5df2\u653e\u5f52'
});

export const ANIMAL_STATUS_OPTIONS = Object.freeze(Object.values(ANIMAL_STATUS));

export const ANIMAL_SPECIES = Object.freeze({
  CAT: '\u732b',
  DOG: '\u72d7',
  OTHER: '\u5176\u4ed6'
});

export const ANIMAL_SPECIES_OPTIONS = Object.freeze(Object.values(ANIMAL_SPECIES));

export const ANIMAL_STATUS_TAG_TYPE = Object.freeze({
  [ANIMAL_STATUS.PENDING_AUDIT]: 'warning',
  [ANIMAL_STATUS.PENDING_RESCUE]: 'danger',
  [ANIMAL_STATUS.TREATING]: 'warning',
  [ANIMAL_STATUS.ADOPTABLE]: 'success',
  [ANIMAL_STATUS.ADOPTED]: 'primary',
  [ANIMAL_STATUS.REJECTED]: 'danger',
  [ANIMAL_STATUS.RELEASED]: 'info'
});
export const ANIMAL_GENDER_OPTIONS = Object.freeze(['\u516c', '\u6bcd', '\u672a\u77e5']);
export const ANIMAL_AGE_STAGE_OPTIONS = Object.freeze(['\u5e7c\u5e74', '\u6210\u5e74', '\u8001\u5e74']);
export const ANIMAL_CARE_LEVEL_OPTIONS = Object.freeze(['\u8f7b\u677e', '\u9002\u4e2d', '\u8f83\u9ad8']);