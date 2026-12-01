const MATCH_LEVEL = Object.freeze({
  HIGH: '\u9ad8\u5339\u914d',
  MEDIUM: '\u4e2d\u5339\u914d',
  CAREFUL: '\u9700\u8c28\u614e'
});

const HOUSING_SCORES = Object.freeze({
  '\u81ea\u6709\u4f4f\u623f': 30,
  '\u6574\u79df\u5408\u79df': 15,
  '\u5bbf\u820d\u9650\u5236': 0
});

const PET_EXPERIENCE_SCORES = Object.freeze({
  '\u8d44\u6df1\u517b\u5ba0': 25,
  '\u6709\u7ecf\u9a8c': 15,
  '\u65e0\u7ecf\u9a8c': 0
});

const CARE_LEVEL_SCORES = Object.freeze({
  '\u8f7b\u677e': 20,
  '\u9002\u4e2d': 10,
  '\u8f83\u9ad8': 0
});

const getDailyHoursScore = (dailyHours) => {
  if (dailyHours >= 4) {
    return 25;
  }
  if (dailyHours >= 2) {
    return 15;
  }
  return 0;
};

const getDailyHoursReason = (dailyHours) => {
  if (dailyHours >= 4) {
    return '\u6bcf\u65e5\u966a\u4f34\u22654\u5c0f\u65f6(+25)';
  }
  if (dailyHours >= 2) {
    return '\u6bcf\u65e5\u966a\u4f342-3\u5c0f\u65f6(+15)';
  }
  return '\u6bcf\u65e5\u966a\u4f34<2\u5c0f\u65f6(+0)';
};

const getMatchLevel = (score) => {
  if (score >= 80) {
    return MATCH_LEVEL.HIGH;
  }
  if (score >= 60) {
    return MATCH_LEVEL.MEDIUM;
  }
  return MATCH_LEVEL.CAREFUL;
};

const calculateMatch = (applicant, animal) => {
  const housingScore = HOUSING_SCORES[applicant.housing_type] ?? 0;
  const experienceScore = PET_EXPERIENCE_SCORES[applicant.pet_experience] ?? 0;
  const dailyHoursScore = getDailyHoursScore(Number(applicant.daily_hours));
  const careScore = CARE_LEVEL_SCORES[animal.care_level] ?? 0;
  const matchScore = housingScore + experienceScore + dailyHoursScore + careScore;

  const reasons = [
    `${applicant.housing_type}(+${housingScore})`,
    `${applicant.pet_experience}(+${experienceScore})`,
    getDailyHoursReason(Number(applicant.daily_hours)),
    `\u7167\u62a4\u96be\u5ea6${animal.care_level}(+${careScore})`
  ];

  return {
    match_score: matchScore,
    match_level: getMatchLevel(matchScore),
    match_reason: reasons.join('\uff1b')
  };
};

module.exports = {
  MATCH_LEVEL,
  HOUSING_SCORES,
  PET_EXPERIENCE_SCORES,
  CARE_LEVEL_SCORES,
  calculateMatch
};