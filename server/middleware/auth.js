const jwt = require('jsonwebtoken');

const db = require('../config/db');
const { ERROR_CODES } = require('./response');

const ROLES = Object.freeze({
  USER: 'user',
  VOLUNTEER: 'volunteer',
  ADMIN: 'admin'
});

const VALID_ROLES = new Set(Object.values(ROLES));

const AUTH_MESSAGES = Object.freeze({
  LOGIN_REQUIRED: '\u8bf7\u5148\u767b\u5f55',
  INVALID_TOKEN: '\u767b\u5f55\u72b6\u6001\u65e0\u6548\u6216\u5df2\u8fc7\u671f\uff0c\u8bf7\u91cd\u65b0\u767b\u5f55',
  ROLE_CHANGED: '\u89d2\u8272\u5df2\u53d8\u66f4\uff0c\u8bf7\u91cd\u65b0\u767b\u5f55',
  FORBIDDEN: '\u6743\u9650\u4e0d\u8db3'
});

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('JWT_SECRET is not configured');
    error.status = 500;
    throw error;
  }
  return secret;
};

const extractBearerToken = (authorization) => {
  if (typeof authorization !== 'string') {
    return null;
  }

  const matched = /^Bearer\s+(\S+)$/i.exec(authorization);
  return matched ? matched[1] : null;
};

const isValidUserId = (id) => {
  return /^[1-9]\d*$/.test(String(id));
};

const sendUnauthorized = (res, message) => {
  return res.fail(401, ERROR_CODES[401], message);
};

const authenticate = (req, res, next) => {
  const token = extractBearerToken(req.get('Authorization'));

  if (!token) {
    return sendUnauthorized(res, AUTH_MESSAGES.LOGIN_REQUIRED);
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    return next(error);
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch (error) {
    return sendUnauthorized(res, AUTH_MESSAGES.INVALID_TOKEN);
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    !isValidUserId(payload.id) ||
    !VALID_ROLES.has(payload.role)
  ) {
    return sendUnauthorized(res, AUTH_MESSAGES.INVALID_TOKEN);
  }

  req.user = { id: payload.id, role: payload.role };
  return next();
};

const authorize = (...allowedRoles) => {
  const roleSet = new Set(allowedRoles);

  return (req, res, next) => {
    if (!req.user) {
      return sendUnauthorized(res, AUTH_MESSAGES.LOGIN_REQUIRED);
    }

    if (!roleSet.has(req.user.role)) {
      return res.fail(403, ERROR_CODES[403], AUTH_MESSAGES.FORBIDDEN);
    }

    return next();
  };
};

const requireConsumptionPermission = (req, res, next) => {
  const flowType = req.body && req.body.flow_type;

  if (flowType !== '\u6d88\u8017') {
    return next();
  }

  return authorize(ROLES.VOLUNTEER, ROLES.ADMIN)(req, res, next);
};
const requireAdmin = async (req, res, next) => {
  if (!req.user) {
    return sendUnauthorized(res, AUTH_MESSAGES.LOGIN_REQUIRED);
  }

  try {
    const [rows] = await db.execute(
      'SELECT role FROM users WHERE id = ? AND status = 1 AND deleted_at IS NULL LIMIT 1',
      [req.user.id]
    );
    const currentRole = rows[0] && rows[0].role;

    if (!currentRole || currentRole !== req.user.role) {
      return sendUnauthorized(res, AUTH_MESSAGES.ROLE_CHANGED);
    }

    if (currentRole !== ROLES.ADMIN) {
      return res.fail(403, ERROR_CODES[403], AUTH_MESSAGES.FORBIDDEN);
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  ROLES,
  AUTH_MESSAGES,
  extractBearerToken,
  authenticate,
  authorize,
  requireAdmin,
  requireConsumptionPermission
};