const statisticsDao = require('../dao/statisticsDao');

const MONTH_COUNT = 6;

const formatUtcMonth = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const getMonthRange = (now = new Date()) => {
  const startAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTH_COUNT - 1), 1));
  const endAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const months = [];

  for (let index = 0; index < MONTH_COUNT; index += 1) {
    months.push(formatUtcMonth(new Date(Date.UTC(
      startAt.getUTCFullYear(),
      startAt.getUTCMonth() + index,
      1
    ))));
  }

  return { startAt, endAt, months };
};

const toCountMap = (rows) => {
  return new Map(rows.map((row) => [row.month, Number(row.count)]));
};

const getStatistics = async (now = new Date()) => {
  const { startAt, endAt, months } = getMonthRange(now);
  const [
    statusRows,
    speciesRows,
    reportRows,
    adoptionRows
  ] = await Promise.all([
    statisticsDao.getStatusDistribution(),
    statisticsDao.getSpeciesDistribution(),
    statisticsDao.getMonthlyReports(startAt, endAt),
    statisticsDao.getMonthlyAdoptions(startAt, endAt)
  ]);

  const reportCounts = toCountMap(reportRows);
  const adoptionCounts = toCountMap(adoptionRows);

  return {
    statusDistribution: statusRows.map((row) => ({
      status: row.status,
      count: Number(row.count)
    })),
    speciesDistribution: speciesRows.map((row) => ({
      species: row.species,
      count: Number(row.count)
    })),
    monthlyTrend: months.map((month) => ({
      month,
      reports: reportCounts.get(month) || 0,
      adoptions: adoptionCounts.get(month) || 0
    }))
  };
};

module.exports = {
  MONTH_COUNT,
  formatUtcMonth,
  getMonthRange,
  getStatistics
};