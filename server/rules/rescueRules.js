const ANIMAL_STATUS = Object.freeze({
  PENDING_AUDIT: '\u5f85\u5ba1\u6838',
  PENDING_RESCUE: '\u5f85\u6551\u52a9',
  TREATING: '\u6cbb\u7597\u4e2d',
  ADOPTABLE: '\u53ef\u9886\u517b',
  ADOPTED: '\u5df2\u9886\u517b',
  REJECTED: '\u5df2\u9a73\u56de',
  RELEASED: '\u5df2\u653e\u5f52'
});

const RESCUE_STAGE = Object.freeze({
  FOUND: '\u53d1\u73b0\u767b\u8bb0',
  MEDICAL_CHECK: '\u9001\u533b\u68c0\u67e5',
  SURGERY: '\u624b\u672f\u6cbb\u7597',
  POST_OPERATIVE: '\u672f\u540e\u5eb7\u590d',
  ADOPTABLE: '\u53ef\u9886\u517b'
});

const RESCUE_TRANSITIONS = Object.freeze({
  [ANIMAL_STATUS.PENDING_RESCUE]: Object.freeze({
    [RESCUE_STAGE.FOUND]: ANIMAL_STATUS.PENDING_RESCUE,
    [RESCUE_STAGE.MEDICAL_CHECK]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.SURGERY]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.POST_OPERATIVE]: ANIMAL_STATUS.TREATING
  }),
  [ANIMAL_STATUS.TREATING]: Object.freeze({
    [RESCUE_STAGE.FOUND]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.MEDICAL_CHECK]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.SURGERY]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.POST_OPERATIVE]: ANIMAL_STATUS.TREATING,
    [RESCUE_STAGE.ADOPTABLE]: ANIMAL_STATUS.ADOPTABLE
  }),
  [ANIMAL_STATUS.ADOPTABLE]: Object.freeze({
    [RESCUE_STAGE.FOUND]: ANIMAL_STATUS.ADOPTABLE
  })
});

const RESCUE_STAGES = Object.freeze(Object.values(RESCUE_STAGE));

const resolveRescueTransition = (animalStatus, stage) => {
  const transitions = RESCUE_TRANSITIONS[animalStatus];

  if (!transitions || !Object.prototype.hasOwnProperty.call(transitions, stage)) {
    return null;
  }

  return transitions[stage];
};

module.exports = {
  ANIMAL_STATUS,
  RESCUE_STAGE,
  RESCUE_STAGES,
  resolveRescueTransition
};