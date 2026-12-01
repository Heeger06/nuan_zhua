const ERROR_CODES = Object.freeze({
  400: 40001,
  401: 40101,
  403: 40301,
  404: 40401,
  409: 40901,
  500: 50001
});

const sendSuccess = (res, data = null, message = 'ok') => {
  return res.status(200).json({ code: 200, message, data });
};

const sendError = (res, status, code, message, data = null) => {
  return res.status(status).json({ code, message, data });
};

const responseMiddleware = (req, res, next) => {
  res.success = (data = null, message = 'ok') => sendSuccess(res, data, message);
  res.fail = (status, code, message, data = null) => sendError(res, status, code, message, data);
  next();
};

const notFound = (req, res) => {
  res.fail(404, ERROR_CODES[404], '\u63a5\u53e3\u4e0d\u5b58\u5728');
};

module.exports = {
  ERROR_CODES,
  responseMiddleware,
  sendError,
  notFound
};