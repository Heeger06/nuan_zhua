const db = require('../config/db');

const findPage = async ({ recordType, flowType, page, pageSize }) => {
  const conditions = ['deleted_at IS NULL'];
  const params = [];

  if (recordType) {
    conditions.push('record_type = ?');
    params.push(recordType);
  }

  if (flowType) {
    conditions.push('flow_type = ?');
    params.push(flowType);
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total FROM volunteers_donations ${whereSql}`,
    params
  );

  const offset = (page - 1) * pageSize;
  const [rows] = await db.execute(
    `SELECT id, record_type, title, participant_or_donor, contact, quantity,
       flow_type, remark, user_id, created_at
     FROM volunteers_donations
     ${whereSql}
     ORDER BY created_at DESC, id DESC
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

const createActivity = async (activity) => {
  const [result] = await db.execute(
    `INSERT INTO volunteers_donations (
       record_type, title, participant_or_donor, contact,
       quantity, flow_type, remark, user_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      activity.record_type,
      activity.title,
      activity.participant_or_donor,
      activity.contact,
      activity.quantity,
      activity.flow_type,
      activity.remark,
      activity.user_id
    ]
  );

  return { id: result.insertId };
};

module.exports = {
  findPage,
  createActivity
};