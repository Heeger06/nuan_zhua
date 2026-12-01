const path = require('path');
const cors = require('cors');
const express = require('express');
const morgan = require('morgan');

const { responseMiddleware, notFound } = require('./middleware/response');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(responseMiddleware);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (req, res) => {
  res.success({ status: 'ok' });
});

app.use(notFound);
app.use(errorHandler);

const port = Number.parseInt(process.env.PORT, 10) || 3000;

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Warm Paw server listening on port ${port}`);
  });
}

module.exports = app;