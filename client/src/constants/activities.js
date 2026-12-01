export const ACTIVITY_RECORD_TYPE = Object.freeze({
  VOLUNTEER: '\u5fd7\u613f',
  MATERIAL: '\u7269\u8d44'
});

export const ACTIVITY_RECORD_TYPE_OPTIONS = Object.freeze(Object.values(ACTIVITY_RECORD_TYPE));

export const ACTIVITY_FLOW_TYPE = Object.freeze({
  SIGN_UP: '\u62a5\u540d',
  DONATE: '\u6350\u8d60',
  CONSUME: '\u6d88\u8017'
});

export const ACTIVITY_FLOW_TYPE_OPTIONS = Object.freeze(Object.values(ACTIVITY_FLOW_TYPE));
export const ACTIVITY_USER_FLOW_TYPE_OPTIONS = Object.freeze([
  ACTIVITY_FLOW_TYPE.SIGN_UP,
  ACTIVITY_FLOW_TYPE.DONATE
]);

export const ACTIVITY_RECORD_TAG_TYPE = Object.freeze({
  [ACTIVITY_RECORD_TYPE.VOLUNTEER]: 'primary',
  [ACTIVITY_RECORD_TYPE.MATERIAL]: 'success'
});

export const ACTIVITY_FLOW_TAG_TYPE = Object.freeze({
  [ACTIVITY_FLOW_TYPE.SIGN_UP]: 'primary',
  [ACTIVITY_FLOW_TYPE.DONATE]: 'success',
  [ACTIVITY_FLOW_TYPE.CONSUME]: 'warning'
});