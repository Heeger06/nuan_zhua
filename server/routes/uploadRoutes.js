const express = require('express');

const { authenticate } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

const router = express.Router();

router.post('/', authenticate, uploadSingle, (req, res) => {
  if (!req.file) {
    return res.fail(400, 40001, '\u8bf7\u9009\u62e9\u8981\u4e0a\u4f20\u7684\u6587\u4ef6');
  }

  return res.success({ url: `/uploads/${req.file.filename}` });
});

module.exports = router;