const db = require('../config/db');

const findByAnimalId = async (animalId) => {
  const [rows] = await db.execute(
    `SELECT id, animal_id, stage, content, cost, handler_name, recorder_id, created_at
     FROM rescue_logs
     WHERE animal_id = ?
     ORDER BY created_at ASC, id ASC`,
    [animalId]
  );

  return rows;
};

const lockAnimalById = async (connection, id) => {
  const [rows] = await connection.execute(
    `SELECT id, status
     FROM animals
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [id]
  );

  return rows[0] || null;
};

const createRescueLog = async (connection, record) => {
  const [result] = await connection.execute(
    `INSERT INTO rescue_logs (animal_id, stage, content, cost, handler_name, recorder_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      record.animal_id,
      record.stage,
      record.content,
      record.cost,
      record.handler_name,
      record.recorder_id
    ]
  );

  return { id: result.insertId };
};

const updateAnimalStatus = async (connection, id, status) => {
  const [result] = await connection.execute(
    `UPDATE animals
     SET status = ?
     WHERE id = ? AND deleted_at IS NULL`,
    [status, id]
  );

  return result.affectedRows;
};

module.exports = {
  findByAnimalId,
  lockAnimalById,
  createRescueLog,
  updateAnimalStatus
};