const db = require('../config/db');
const adoptionDao = require('../dao/adoptionDao');
const { ROLES } = require('../middleware/auth');
const { calculateMatch } = require('../rules/matchRule');

const ADOPTION_AUDIT_STATUS = Object.freeze({
  PENDING: '\u5f85\u5ba1\u6838',
  APPROVED: '\u5df2\u901a\u8fc7',
  REJECTED: '\u5df2\u9a73\u56de'
});

const FOLLOW_UP_STATUS = Object.freeze({
  PENDING: '\u5f85\u56de\u8bbf',
  COMPLETED: '\u5df2\u56de\u8bbf',
  ABNORMAL: '\u5f02\u5e38'
});

const ANIMAL_STATUS = Object.freeze({
  ADOPTABLE: '\u53ef\u9886\u517b',
  ADOPTED: '\u5df2\u9886\u517b'
});

const FOLLOW_UP_DELAY_MS = 7 * 24 * 60 * 60 * 1000;

const createServiceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const createApplication = async (payload, applicantId) => {
  const animal = await adoptionDao.findAnimalForApplication(payload.animal_id);

  if (!animal || animal.status !== ANIMAL_STATUS.ADOPTABLE) {
    throw createServiceError(409, '\u8be5\u52a8\u7269\u5f53\u524d\u4e0d\u53ef\u7533\u8bf7\u9886\u517b');
  }

  const match = calculateMatch(payload, animal);

  try {
    const application = await adoptionDao.createApplication({
      animal_id: payload.animal_id,
      applicant_id: applicantId,
      applicant_name: payload.applicant_name,
      contact: payload.contact,
      housing_type: payload.housing_type,
      pet_experience: payload.pet_experience,
      daily_hours: payload.daily_hours,
      match_score: match.match_score,
      match_level: match.match_level,
      match_reason: match.match_reason
    });

    return {
      id: application.id,
      match_score: match.match_score,
      match_level: match.match_level,
      match_reason: match.match_reason
    };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw createServiceError(
        409,
        '\u60a8\u5bf9\u8be5\u52a8\u7269\u5df2\u6709\u5f85\u5ba1\u6838\u7533\u8bf7\uff0c\u8bf7\u52ff\u91cd\u590d\u63d0\u4ea4'
      );
    }
    throw error;
  }
};

const listApplications = async (query, user) => {
  const isAdmin = user.role === ROLES.ADMIN;
  const sort = query.sort || (isAdmin ? 'match_score' : 'created_at');
  const order = query.order || (isAdmin && sort === 'created_at' ? 'asc' : 'desc');

  return adoptionDao.findPage({
    applicantId: isAdmin ? null : user.id,
    auditStatus: query.audit_status,
    animalId: query.animal_id,
    followUpStatus: query.follow_up_status,
    sort,
    order,
    page: query.page,
    pageSize: query.pageSize
  });
};

const auditApplication = async (id, payload) => {
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const application = await adoptionDao.lockApplicationById(connection, id);
    if (!application || application.audit_status !== ADOPTION_AUDIT_STATUS.PENDING) {
      throw createServiceError(409, '\u8be5\u7533\u8bf7\u5f53\u524d\u4e0d\u53ef\u5ba1\u6279');
    }

    const auditedAt = new Date();
    let animalStatus;

    if (payload.action === 'approve') {
      const animalAffectedRows = await adoptionDao.updateAnimalToAdopted(
        connection,
        application.animal_id
      );

      if (animalAffectedRows !== 1) {
        throw createServiceError(
          409,
          '\u8be5\u52a8\u7269\u5f53\u524d\u4e0d\u53ef\u9886\u517b\uff0c\u53ef\u80fd\u5df2\u88ab\u5176\u4ed6\u7533\u8bf7\u5360\u7528'
        );
      }

      const followUpAt = payload.follow_up_at
        || new Date(auditedAt.getTime() + FOLLOW_UP_DELAY_MS);
      const applicationAffectedRows = await adoptionDao.approveApplication(connection, id, {
        audit_remark: payload.audit_remark || '',
        audited_at: auditedAt,
        follow_up_at: followUpAt
      });

      if (applicationAffectedRows !== 1) {
        throw createServiceError(409, '\u8be5\u7533\u8bf7\u5f53\u524d\u4e0d\u53ef\u5ba1\u6279');
      }

      animalStatus = ANIMAL_STATUS.ADOPTED;
    } else {
      const applicationAffectedRows = await adoptionDao.rejectApplication(connection, id, {
        audit_remark: payload.audit_remark || '',
        audited_at: auditedAt
      });

      if (applicationAffectedRows !== 1) {
        throw createServiceError(409, '\u8be5\u7533\u8bf7\u5f53\u524d\u4e0d\u53ef\u5ba1\u6279');
      }

      animalStatus = await adoptionDao.findAnimalStatus(connection, application.animal_id);
    }

    await connection.commit();
    return {
      id,
      audit_status: payload.action === 'approve'
        ? ADOPTION_AUDIT_STATUS.APPROVED
        : ADOPTION_AUDIT_STATUS.REJECTED,
      animal_status: animalStatus
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        // Preserve the original service/database error.
      }
    }
    throw error;
  } finally {
    connection.release();
  }
};

const updateFollowUp = async (id, payload) => {
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const application = await adoptionDao.lockApplicationById(connection, id);
    if (!application || application.audit_status !== ADOPTION_AUDIT_STATUS.APPROVED) {
      throw createServiceError(409, '\u4ec5\u5df2\u901a\u8fc7\u7684\u7533\u8bf7\u53ef\u66f4\u65b0\u56de\u8bbf');
    }

    const followUp = {
      follow_up_status: Object.prototype.hasOwnProperty.call(payload, 'follow_up_status')
        ? payload.follow_up_status
        : application.follow_up_status,
      follow_up_at: Object.prototype.hasOwnProperty.call(payload, 'follow_up_at')
        ? payload.follow_up_at
        : application.follow_up_at,
      follow_up_remark: Object.prototype.hasOwnProperty.call(payload, 'follow_up_remark')
        ? payload.follow_up_remark
        : application.follow_up_remark
    };

    await adoptionDao.updateFollowUp(connection, id, followUp);
    await connection.commit();
    return { id, ...followUp };
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        // Preserve the original service/database error.
      }
    }
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  ADOPTION_AUDIT_STATUS,
  FOLLOW_UP_STATUS,
  ANIMAL_STATUS,
  FOLLOW_UP_DELAY_MS,
  createApplication,
  listApplications,
  auditApplication,
  updateFollowUp
};