const db = require('../config/db');

const findCredentialsByUsername = async (username) => {
  const [rows] = await db.execute(
    `SELECT id, username, password_hash, nickname, role
     FROM users
     WHERE username = ? AND status = 1 AND deleted_at IS NULL
     LIMIT 1`,
    [username]
  );

  return rows[0] || null;
};

const createUser = async ({ username, passwordHash, nickname, phone, role }) => {
  const [result] = await db.execute(
    `INSERT INTO users (username, password_hash, nickname, phone, role)
     VALUES (?, ?, ?, ?, ?)`,
    [username, passwordHash, nickname, phone, role]
  );

  return { id: result.insertId, username, role };
};

const findProfileById = async (id) => {
  const [rows] = await db.execute(
    `SELECT id, username, nickname, phone, role
     FROM users
     WHERE id = ? AND status = 1 AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

const lockActiveAdminRows = async (connection) => {
  const [rows] = await connection.execute(
    `SELECT id, role
     FROM users
     WHERE role = 'admin' AND status = 1 AND deleted_at IS NULL
     ORDER BY id ASC
     FOR UPDATE`
  );

  return rows;
};

const lockActiveUserById = async (connection, id) => {
  const [rows] = await connection.execute(
    `SELECT id, role
     FROM users
     WHERE id = ? AND status = 1 AND deleted_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [id]
  );

  return rows[0] || null;
};

const updateRole = async (connection, id, role) => {
  const [result] = await connection.execute(
    'UPDATE users SET role = ? WHERE id = ? AND status = 1 AND deleted_at IS NULL',
    [role, id]
  );

  return result.affectedRows;
};

module.exports = {
  findCredentialsByUsername,
  createUser,
  findProfileById,
  lockActiveAdminRows,
  lockActiveUserById,
  updateRole
};