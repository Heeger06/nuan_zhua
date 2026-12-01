const mysql = require('mysql2/promise');

const parsePositiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parsePositiveInteger(process.env.DB_PORT, 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'warm_paw',
  charset: 'utf8mb4',
  timezone: 'Z',
  waitForConnections: true,
  connectionLimit: parsePositiveInteger(process.env.DB_POOL_SIZE, 10),
  queueLimit: 0
});

module.exports = pool;