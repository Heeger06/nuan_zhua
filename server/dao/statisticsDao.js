const db = require('../config/db');

const getStatusDistribution = async () => {
  const [rows] = await db.execute(
    `SELECT status, COUNT(*) AS count
     FROM animals
     WHERE deleted_at IS NULL
     GROUP BY status
     ORDER BY status ASC`
  );

  return rows;
};

const getSpeciesDistribution = async () => {
  const [rows] = await db.execute(
    `SELECT species, COUNT(*) AS count
     FROM animals
     WHERE deleted_at IS NULL
     GROUP BY species
     ORDER BY species ASC`
  );

  return rows;
};

const getMonthlyReports = async (startAt, endAt) => {
  const [rows] = await db.execute(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
     FROM animals
     WHERE deleted_at IS NULL AND created_at >= ? AND created_at < ?
     GROUP BY DATE_FORMAT(created_at, '%Y-%m')
     ORDER BY month ASC`,
    [startAt, endAt]
  );

  return rows;
};

const getMonthlyAdoptions = async (startAt, endAt) => {
  const [rows] = await db.execute(
    `SELECT DATE_FORMAT(audited_at, '%Y-%m') AS month, COUNT(*) AS count
     FROM adoption_apps
     WHERE deleted_at IS NULL
       AND audit_status = '\u5df2\u901a\u8fc7'
       AND audited_at >= ? AND audited_at < ?
     GROUP BY DATE_FORMAT(audited_at, '%Y-%m')
     ORDER BY month ASC`,
    [startAt, endAt]
  );

  return rows;
};

module.exports = {
  getStatusDistribution,
  getSpeciesDistribution,
  getMonthlyReports,
  getMonthlyAdoptions
};