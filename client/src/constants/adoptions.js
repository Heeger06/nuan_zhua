export const ADOPTION_AUDIT_STATUS = Object.freeze({
  PENDING: '\u5f85\u5ba1\u6838',
  APPROVED: '\u5df2\u901a\u8fc7',
  REJECTED: '\u5df2\u9a73\u56de'
});

export const ADOPTION_AUDIT_STATUS_OPTIONS = Object.freeze(Object.values(ADOPTION_AUDIT_STATUS));

export const ADOPTION_AUDIT_TAG_TYPE = Object.freeze({
  [ADOPTION_AUDIT_STATUS.PENDING]: 'warning',
  [ADOPTION_AUDIT_STATUS.APPROVED]: 'success',
  [ADOPTION_AUDIT_STATUS.REJECTED]: 'danger'
});

export const FOLLOW_UP_STATUS = Object.freeze({
  PENDING: '\u5f85\u56de\u8bbf',
  COMPLETED: '\u5df2\u56de\u8bbf',
  ABNORMAL: '\u5f02\u5e38'
});

export const FOLLOW_UP_STATUS_OPTIONS = Object.freeze(Object.values(FOLLOW_UP_STATUS));

export const FOLLOW_UP_TAG_TYPE = Object.freeze({
  [FOLLOW_UP_STATUS.PENDING]: 'warning',
  [FOLLOW_UP_STATUS.COMPLETED]: 'success',
  [FOLLOW_UP_STATUS.ABNORMAL]: 'danger'
});

export const HOUSING_TYPE_OPTIONS = Object.freeze([
  '\u81ea\u6709\u4f4f\u623f',
  '\u6574\u79df\u5408\u79df',
  '\u5bbf\u820d\u9650\u5236'
]);

export const PET_EXPERIENCE_OPTIONS = Object.freeze([
  '\u65e0\u7ecf\u9a8c',
  '\u6709\u7ecf\u9a8c',
  '\u8d44\u6df1\u517b\u5ba0'
]);

export const ADOPTION_SORT_OPTIONS = Object.freeze([
  { label: '\u5339\u914d\u5206\u4f18\u5148', sort: 'match_score', order: 'desc' },
  { label: '\u6700\u65b0\u7533\u8bf7', sort: 'created_at', order: 'desc' },
  { label: '\u6700\u65e9\u7533\u8bf7', sort: 'created_at', order: 'asc' }
]);