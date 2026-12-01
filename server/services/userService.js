const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../config/db');
const userDao = require('../dao/userDao');
const { ROLES, AUTH_MESSAGES } = require('../middleware/auth');

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRES_IN = '7d';

const createServiceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw createServiceError(500, 'JWT_SECRET is not configured');
  }
  return secret;
};

const register = async ({ username, password, nickname, phone }) => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await userDao.createUser({
      username,
      passwordHash,
      nickname,
      phone,
      role: ROLES.USER
    });

    return {
      id: user.id,
      username: user.username,
      role: user.role
    };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw createServiceError(409, '\u7528\u6237\u540d\u5df2\u5b58\u5728');
    }
    throw error;
  }
};

const login = async ({ username, password }) => {
  const user = await userDao.findCredentialsByUsername(username);
  const passwordMatched = user
    ? await bcrypt.compare(password, user.password_hash)
    : false;

  if (!user || !passwordMatched) {
    throw createServiceError(401, '\u7528\u6237\u540d\u6216\u5bc6\u7801\u9519\u8bef');
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      nickname: user.nickname || '',
      role: user.role
    }
  };
};

const getProfile = async (id) => {
  const user = await userDao.findProfileById(id);

  if (!user) {
    throw createServiceError(401, AUTH_MESSAGES.INVALID_TOKEN);
  }

  return user;
};

const changeRole = async (id, role) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const adminRows = await userDao.lockActiveAdminRows(connection);
    const targetUser = await userDao.lockActiveUserById(connection, id);

    if (!targetUser) {
      throw createServiceError(404, '\u7528\u6237\u4e0d\u5b58\u5728');
    }

    if (
      targetUser.role === ROLES.ADMIN &&
      role !== ROLES.ADMIN &&
      adminRows.length <= 1
    ) {
      throw createServiceError(409, '\u4e0d\u5141\u8bb8\u964d\u7ea7\u6700\u540e\u4e00\u4e2a admin');
    }

    const affectedRows = await userDao.updateRole(connection, id, role);
    if (affectedRows !== 1) {
      throw createServiceError(409, '\u89d2\u8272\u66f4\u65b0\u5931\u8d25');
    }

    await connection.commit();
    return { id: targetUser.id, role };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // Preserve the original service/database error.
    }
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  BCRYPT_ROUNDS,
  JWT_EXPIRES_IN,
  register,
  login,
  getProfile,
  changeRole
};