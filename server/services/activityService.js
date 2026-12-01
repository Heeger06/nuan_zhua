const activityDao = require('../dao/activityDao');

const listActivities = async (query) => {
  return activityDao.findPage({
    recordType: query.record_type,
    flowType: query.flow_type,
    page: query.page,
    pageSize: query.pageSize
  });
};

const createActivity = async (payload, userId) => {
  return activityDao.createActivity({
    record_type: payload.record_type,
    title: payload.title,
    participant_or_donor: payload.participant_or_donor,
    contact: payload.contact,
    quantity: payload.quantity,
    flow_type: payload.flow_type,
    remark: payload.remark,
    user_id: userId
  });
};

module.exports = {
  listActivities,
  createActivity
};