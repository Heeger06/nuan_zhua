const { ERROR_CODES, sendError } = require('./response');

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return sendError(
      res,
      400,
      ERROR_CODES[400],
      '\u8bf7\u6c42\u4f53\u683c\u5f0f\u9519\u8bef\u6216\u8d85\u51fa\u9650\u5236'
    );
  }

  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? '\u6587\u4ef6\u5927\u5c0f\u4e0d\u80fd\u8d85\u8fc7 5MB'
      : '\u6587\u4ef6\u4e0a\u4f20\u5931\u8d25';

    return sendError(res, 400, ERROR_CODES[400], message);
  }

  const requestedStatus = Number(err.status);
  const status = ERROR_CODES[requestedStatus] ? requestedStatus : 500;
  const code = ERROR_CODES[status];
  const message = status === 500
    ? '\u670d\u52a1\u5668\u5185\u90e8\u9519\u8bef'
    : (err.message || '\u8bf7\u6c42\u5904\u7406\u5931\u8d25');

  if (status === 500) {
    console.error(err);
  }

  return sendError(res, status, code, message);
};

module.exports = errorHandler;