const db = require('../config/db');
const rescueDao = require('../dao/rescueDao');
const { resolveRescueTransition } = require('../rules/rescueRules');

const createServiceError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const listRescues = async (animalId) => {
  return rescueDao.findByAnimalId(animalId);
};

const createRescue = async (payload, recorderId) => {
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const animal = await rescueDao.lockAnimalById(connection, payload.animal_id);
    if (!animal) {
      throw createServiceError(409, '\u52a8\u7269\u4e0d\u5b58\u5728\u6216\u5df2\u5220\u9664');
    }

    const nextStatus = resolveRescueTransition(animal.status, payload.stage);
    if (!nextStatus) {
      throw createServiceError(
        409,
        '\u5f53\u524d\u52a8\u7269\u72b6\u6001\u4e0d\u5141\u8bb8\u767b\u8bb0\u8be5\u6551\u52a9\u9636\u6bb5'
      );
    }

    const rescueLog = await rescueDao.createRescueLog(connection, {
      animal_id: payload.animal_id,
      stage: payload.stage,
      content: payload.content,
      cost: payload.cost,
      handler_name: payload.handler_name || '\u5fd7\u613f\u8005',
      recorder_id: recorderId
    });

    if (nextStatus !== animal.status) {
      const affectedRows = await rescueDao.updateAnimalStatus(
        connection,
        animal.id,
        nextStatus
      );

      if (affectedRows !== 1) {
        throw createServiceError(
          409,
          '\u5f53\u524d\u52a8\u7269\u72b6\u6001\u4e0d\u5141\u8bb8\u767b\u8bb0\u8be5\u6551\u52a9\u9636\u6bb5'
        );
      }
    }

    await connection.commit();
    return { id: rescueLog.id, animal_status: nextStatus };
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        // Preserve the original service/database error.
      }
    }
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = {
  listRescues,
  createRescue
};