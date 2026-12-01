const db = require('../config/db');

const LIST_FIELDS = `id, code, name, species, breed, gender, age_stage, color,
  care_level, health_status, image_url, status, found_location, created_at`;

const findPage = async ({ status, species, keyword, page, pageSize }) => {
  const conditions = ['deleted_at IS NULL'];
  const params = [];

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }

  if (species) {
    conditions.push('species = ?');
    params.push(species);
  }

  if (keyword) {
    conditions.push('(name LIKE ? OR code LIKE ? OR found_location LIKE ?)');
    const pattern = `%${keyword}%`;
    params.push(pattern, pattern, pattern);
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total FROM animals ${whereSql}`,
    params
  );

  const offset = (page - 1) * pageSize;
  const [rows] = await db.execute(
    `SELECT ${LIST_FIELDS}
     FROM animals
     ${whereSql}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    list: rows,
    total: Number(countRows[0].total),
    page,
    pageSize
  };
};

const findById = async (id) => {
  const [rows] = await db.execute(
    `SELECT ${LIST_FIELDS}, description, reject_reason
     FROM animals
     WHERE id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

const findDuplicateReport = async ({ species, foundLocation, createdAfter }) => {
  const [rows] = await db.execute(
    `SELECT id
     FROM animals
     WHERE species = ?
       AND found_location = ?
       AND status <> '\u5df2\u9a73\u56de'
       AND deleted_at IS NULL
       AND created_at >= ?
     LIMIT 1`,
    [species, foundLocation, createdAfter]
  );

  return rows[0] || null;
};

const findLatestCodeByPrefix = async (prefix) => {
  const [rows] = await db.execute(
    `SELECT code
     FROM animals
     WHERE code LIKE ?
     ORDER BY CAST(SUBSTRING(code, 9) AS UNSIGNED) DESC
     LIMIT 1`,
    [`${prefix}%`]
  );

  return rows[0] ? rows[0].code : null;
};

const createAnimal = async (animal) => {
  const [result] = await db.execute(
    `INSERT INTO animals (
       code, name, species, breed, gender, age_stage, color,
       neutered, vaccinated, health_status, care_level, found_location,
       description, image_url, status, reporter_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      animal.code,
      animal.name,
      animal.species,
      animal.breed,
      animal.gender,
      animal.age_stage,
      animal.color,
      Number(animal.neutered),
      Number(animal.vaccinated),
      animal.health_status,
      animal.care_level,
      animal.found_location,
      animal.description,
      animal.image_url,
      animal.status,
      animal.reporter_id
    ]
  );

  return {
    id: result.insertId,
    code: animal.code,
    status: animal.status
  };
};

const auditAnimal = async (id, status, rejectReason) => {
  const [result] = await db.execute(
    `UPDATE animals
     SET status = ?, reject_reason = ?
     WHERE id = ? AND status = '\u5f85\u5ba1\u6838' AND deleted_at IS NULL`,
    [status, rejectReason, id]
  );

  return result.affectedRows;
};

const releaseAnimal = async (id) => {
  const [result] = await db.execute(
    `UPDATE animals
     SET status = '\u5df2\u653e\u5f52'
     WHERE id = ? AND status = '\u53ef\u9886\u517b' AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows;
};

module.exports = {
  findPage,
  findById,
  findDuplicateReport,
  findLatestCodeByPrefix,
  createAnimal,
  auditAnimal,
  releaseAnimal
};