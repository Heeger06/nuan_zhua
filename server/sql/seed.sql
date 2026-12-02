USE warm_paw;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

START TRANSACTION;

-- Fixed seed user IDs: admin=1, volunteer01=2, user01=3. New users start at 2428524000. Password: 123456.
INSERT INTO users (id, username, password_hash, nickname, phone, role, status)
VALUES
  (1, 'admin', '$2b$10$UQ408sWKXImzt.I2uxOasudXHE8c/H51Y3WdKqbRVmoLfQr7v9hTW', '管理员', '13800000001', 'admin', 1),
  (2, 'volunteer01', '$2b$10$UQ408sWKXImzt.I2uxOasudXHE8c/H51Y3WdKqbRVmoLfQr7v9hTW', '志愿者小李', '13800000002', 'volunteer', 1),
  (3, 'user01', '$2b$10$UQ408sWKXImzt.I2uxOasudXHE8c/H51Y3WdKqbRVmoLfQr7v9hTW', '普通用户小王', '13800000003', 'user', 1)
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  nickname = VALUES(nickname),
  phone = VALUES(phone),
  role = VALUES(role),
  status = VALUES(status),
  deleted_at = NULL;

-- 8 条动物覆盖全部 7 个状态，其中可领养 2 条
INSERT INTO animals (
  id, code, name, species, breed, gender, age_stage, color,
  neutered, vaccinated, health_status, care_level, found_location,
  description, image_url, status, reject_reason, reporter_id, created_at
)
VALUES
  (1, 'PZ-2026-001', '小灰', '猫', '中华田园', '公', '成年', '灰色', 0, 1, '良好', '适中', '东区花园', '亲人，等待管理员审核。', '', '待审核', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY)),
  (2, 'PZ-2026-002', '阿黄', '狗', '中华田园', '母', '成年', '黄色', 1, 1, '需观察', '适中', '南门公交站', '后腿有轻微擦伤，等待救助。', '', '待救助', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 35 DAY)),
  (3, 'PZ-2026-003', '团子', '猫', '英短', '母', '幼年', '白色', 0, 0, '术后恢复', '较高', '西区地下车库', '已完成送医检查，正在治疗中。', '', '治疗中', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 70 DAY)),
  (4, 'PZ-2026-004', '小橘', '猫', '中华田园', '公', '成年', '橘色', 1, 1, '良好', '轻松', '北门便利店', '性格温顺，已完成基础检查。', '', '可领养', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 110 DAY)),
  (5, 'PZ-2026-005', '豆豆', '狗', '柯基', '母', '成年', '棕白', 1, 1, '良好', '较高', '河滨公园', '需要较多陪伴和固定运动。', '', '可领养', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 140 DAY)),
  (6, 'PZ-2026-006', '雪球', '猫', '中华田园', '母', '成年', '白色', 1, 1, '良好', '轻松', '老校区宿舍区', '已完成领养。', '', '已领养', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 170 DAY)),
  (7, 'PZ-2026-007', '黑仔', '狗', '中华田园', '公', '成年', '黑色', 0, 0, '皮肤问题', '较高', '工业路', '现场照片不清晰，无法确认动物状态。', '', '已驳回', '现场照片不清晰，无法确认动物状态', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 200 DAY)),
  (8, 'PZ-2026-008', '花花', '猫', '中华田园', '母', '成年', '三花', 1, 1, '良好', '适中', '城郊仓库', '经观察确认适合原环境放归。', '', '已放归', '', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 230 DAY))
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  species = VALUES(species),
  breed = VALUES(breed),
  gender = VALUES(gender),
  age_stage = VALUES(age_stage),
  color = VALUES(color),
  neutered = VALUES(neutered),
  vaccinated = VALUES(vaccinated),
  health_status = VALUES(health_status),
  care_level = VALUES(care_level),
  found_location = VALUES(found_location),
  description = VALUES(description),
  image_url = VALUES(image_url),
  status = VALUES(status),
  reject_reason = VALUES(reject_reason),
  reporter_id = VALUES(reporter_id),
  created_at = VALUES(created_at),
  deleted_at = NULL;

-- 3 条救助记录，关联治疗中与可领养动物
INSERT INTO rescue_logs (id, animal_id, stage, content, cost, handler_name, recorder_id, created_at)
VALUES
  (1, 3, '发现登记', '在地下车库发现幼猫，精神状态较弱。', 0.00, '志愿者小李', 2, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 65 DAY)),
  (2, 3, '送医检查', '送往合作医院完成基础检查并开始治疗。', 380.00, '志愿者小李', 2, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 DAY)),
  (3, 4, '术后康复', '完成绝育手术，术后恢复情况良好。', 260.00, '志愿者小李', 2, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 95 DAY))
ON DUPLICATE KEY UPDATE
  animal_id = VALUES(animal_id),
  stage = VALUES(stage),
  content = VALUES(content),
  cost = VALUES(cost),
  handler_name = VALUES(handler_name),
  recorder_id = VALUES(recorder_id),
  created_at = VALUES(created_at);

-- 3 条领养申请：高匹配已通过、需谨慎待审核、已通过且已回访
INSERT INTO adoption_apps (
  id, animal_id, applicant_id, applicant_name, contact, housing_type,
  pet_experience, daily_hours, match_score, match_level, match_reason,
  audit_status, audit_remark, audited_at, follow_up_status,
  follow_up_at, follow_up_remark, created_at
)
VALUES
  (
    1, 6, 3, '王小明', '13900000003', '自有住房',
    '资深养宠', 4, 100, '高匹配',
    '自有住房(+30)；资深养宠(+25)；每日陪伴≥4小时(+25)；照护难度轻松(+20)',
    '已通过', '资料完整，符合领养条件', DATE_SUB(UTC_TIMESTAMP(), INTERVAL 5 DAY),
    '待回访', DATE_ADD(UTC_TIMESTAMP(), INTERVAL 2 DAY), '领养后第七天回访',
    DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY)
  ),
  (
    2, 5, 3, '王小明', '13900000003', '宿舍限制',
    '无经验', 1, 0, '需谨慎',
    '宿舍限制(+0)；无经验(+0)；每日陪伴<2小时(+0)；照护难度较高(+0)',
    '待审核', '', NULL,
    '待回访', NULL, '', DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)
  ),
  (
    3, 6, 2, '李四', '13900000002', '整租合租',
    '有经验', 3, 65, '中匹配',
    '整租合租(+15)；有经验(+15)；每日陪伴2-3小时(+15)；照护难度轻松(+20)',
    '已通过', '已完成领养', DATE_SUB(UTC_TIMESTAMP(), INTERVAL 20 DAY),
    '已回访', DATE_SUB(UTC_TIMESTAMP(), INTERVAL 13 DAY), '回访状态良好，饮食和作息正常',
    DATE_SUB(UTC_TIMESTAMP(), INTERVAL 21 DAY)
  )
ON DUPLICATE KEY UPDATE
  animal_id = VALUES(animal_id),
  applicant_id = VALUES(applicant_id),
  applicant_name = VALUES(applicant_name),
  contact = VALUES(contact),
  housing_type = VALUES(housing_type),
  pet_experience = VALUES(pet_experience),
  daily_hours = VALUES(daily_hours),
  match_score = VALUES(match_score),
  match_level = VALUES(match_level),
  match_reason = VALUES(match_reason),
  audit_status = VALUES(audit_status),
  audit_remark = VALUES(audit_remark),
  audited_at = VALUES(audited_at),
  follow_up_status = VALUES(follow_up_status),
  follow_up_at = VALUES(follow_up_at),
  follow_up_remark = VALUES(follow_up_remark),
  created_at = VALUES(created_at),
  deleted_at = NULL;

-- 3 条志愿与物资记录
INSERT INTO volunteers_donations (
  id, record_type, title, participant_or_donor, contact,
  quantity, flow_type, remark, user_id, created_at
)
VALUES
  (1, '志愿', '社区流浪动物绝育宣传', '普通用户小王', '13800000003', 1, '报名', '周末参加宣传活动', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY)),
  (2, '物资', '猫粮捐赠', '普通用户小王', '13800000003', 5, '捐赠', '捐赠 5 袋猫粮', 3, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY)),
  (3, '物资', '救助站猫粮消耗', '志愿者小李', '13800000002', 2, '消耗', '用于治疗中猫咪日常喂养', 2, DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY))
ON DUPLICATE KEY UPDATE
  record_type = VALUES(record_type),
  title = VALUES(title),
  participant_or_donor = VALUES(participant_or_donor),
  contact = VALUES(contact),
  quantity = VALUES(quantity),
  flow_type = VALUES(flow_type),
  remark = VALUES(remark),
  user_id = VALUES(user_id),
  created_at = VALUES(created_at),
  deleted_at = NULL;

COMMIT;