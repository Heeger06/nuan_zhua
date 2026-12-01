const db = require('../config/db');

const findAnimalForApplication = async (animalId) => {
  const [rows] = await db.execute(
    `SELECT id, status, care_level
     FROM animals
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [animalId]
  );

  return rows[0] || null;
};

const createApplication = async (application) => {
  const [result] = await db.execute(
    `INSERT INTO adoption_apps (
       animal_id, applicant_id, applicant_name, contact, housing_type,
       pet_experience, daily_hours, match_score, match_level, match_reason,
       audit_status, follow_up_status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '\u5f85\u5ba1\u6838', '\u5f85\u56de\u8bbf')`,
    [
      application.animal_id,
      application.applicant_id,
      application.applicant_name,
      application.contact,
      application.housing_type,
      application.pet_experience,
      application.daily_hours,
      application.match_score,
      application.match_level,
      application.match_reason
    ]
  );

  return { id: result.insertId };
};

const findPage = async ({
  applicantId,
  auditStatus,
  animalId,
  followUpStatus,
  sort,
  order,
  page,
  pageSize
}) => {
  const conditions = ['aa.deleted_at IS NULL'];
  const params = [];

  if (applicantId !== null) {
    conditions.push('aa.applicant_id = ?');
    params.push(applicantId);
  }

  if (auditStatus) {
    conditions.push('aa.audit_status = ?');
    params.push(auditStatus);
  }

  if (animalId) {
    conditions.push('aa.animal_id = ?');
    params.push(animalId);
  }

  if (followUpStatus) {
    conditions.push('aa.follow_up_status = ?');
    params.push(followUpStatus);
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total FROM adoption_apps aa ${whereSql}`,
    params
  );

  let orderSql;
  if (sort === 'match_score') {
    orderSql = `ORDER BY aa.match_score ${order}, aa.created_at ASC, aa.id ASC`;
  } else {
    orderSql = `ORDER BY aa.created_at ${order}, aa.id ${order}`;
  }

  const offset = (page - 1) * pageSize;
  const [rows] = await db.execute(
    `SELECT aa.id, aa.animal_id, aa.applicant_id, aa.applicant_name, aa.contact,
       aa.housing_type, aa.pet_experience, aa.daily_hours, aa.match_score,
       aa.match_level, aa.match_reason, aa.audit_status, aa.audit_remark,
       aa.audited_at, aa.follow_up_status, aa.follow_up_at, aa.follow_up_remark,
       aa.created_at, a.code AS animal_code, a.name AS animal_name,
       a.status AS animal_status
     FROM adoption_apps aa
     LEFT JOIN animals a ON a.id = aa.animal_id
     ${whereSql}
     ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    list: rows,
    total: Number(countRows[0].total),
    page,
    pageSize
  };
};

const lockApplicationById = async (connection, id) => {
  const [rows] = await connection.execute(
    `SELECT id, animal_id, audit_status, follow_up_status, follow_up_at, follow_up_remark
     FROM adoption_apps
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [id]
  );

  return rows[0] || null;
};

const updateAnimalToAdopted = async (connection, animalId) => {
  const [result] = await connection.execute(
    `UPDATE animals
     SET status = '\u5df2\u9886\u517b'
     WHERE id = ? AND status = '\u53ef\u9886\u517b' AND deleted_at IS NULL`,
    [animalId]
  );

  return result.affectedRows;
};

const findAnimalStatus = async (connection, animalId) => {
  const [rows] = await connection.execute(
    `SELECT status
     FROM animals
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [animalId]
  );

  return rows[0] ? rows[0].status : null;
};

const approveApplication = async (connection, id, data) => {
  const [result] = await connection.execute(
    `UPDATE adoption_apps
     SET audit_status = '\u5df2\u901a\u8fc7',
       audit_remark = ?,
       audited_at = ?,
       follow_up_status = '\u5f85\u56de\u8bbf',
       follow_up_at = ?
     WHERE id = ? AND audit_status = '\u5f85\u5ba1\u6838' AND deleted_at IS NULL`,
    [data.audit_remark, data.audited_at, data.follow_up_at, id]
  );

  return result.affectedRows;
};

const rejectApplication = async (connection, id, data) => {
  const [result] = await connection.execute(
    `UPDATE adoption_apps
     SET audit_status = '\u5df2\u9a73\u56de',
       audit_remark = ?,
       audited_at = ?
     WHERE id = ? AND audit_status = '\u5f85\u5ba1\u6838' AND deleted_at IS NULL`,
    [data.audit_remark, data.audited_at, id]
  );

  return result.affectedRows;
};

const updateFollowUp = async (connection, id, data) => {
  const [result] = await connection.execute(
    `UPDATE adoption_apps
     SET follow_up_status = ?, follow_up_at = ?, follow_up_remark = ?
     WHERE id = ? AND audit_status = '\u5df2\u901a\u8fc7' AND deleted_at IS NULL`,
    [data.follow_up_status, data.follow_up_at, data.follow_up_remark, id]
  );

  return result.affectedRows;
};

module.exports = {
  findAnimalForApplication,
  createApplication,
  findPage,
  lockApplicationById,
  updateAnimalToAdopted,
  findAnimalStatus,
  approveApplication,
  rejectApplication,
  updateFollowUp
};