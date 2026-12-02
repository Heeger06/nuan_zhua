CREATE DATABASE IF NOT EXISTS warm_paw
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER DATABASE warm_paw
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE warm_paw;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 0. 用户表
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '登录名',
  password_hash VARCHAR(100) NOT NULL COMMENT 'bcrypt 哈希',
  nickname VARCHAR(50) DEFAULT '' COMMENT '昵称',
  phone VARCHAR(20) DEFAULT '' COMMENT '手机号',
  role VARCHAR(20) NOT NULL DEFAULT 'user' COMMENT 'user/volunteer/admin',
  status TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1正常 0禁用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  KEY idx_role (role),
  CONSTRAINT chk_users_role CHECK (role IN ('user','volunteer','admin'))
) ENGINE=InnoDB AUTO_INCREMENT=2428524000 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

ALTER TABLE users AUTO_INCREMENT = 2428524000;

-- 1. 流浪动物档案
CREATE TABLE IF NOT EXISTS animals (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE COMMENT '动物编号，如 PZ-2026-001，服务端生成',
  name VARCHAR(50) NOT NULL,
  species VARCHAR(20) NOT NULL COMMENT '猫/狗/其他',
  breed VARCHAR(50) DEFAULT '中华田园',
  gender VARCHAR(10) DEFAULT '未知' COMMENT '公/母/未知',
  age_stage VARCHAR(20) DEFAULT '成年' COMMENT '幼年/成年/老年',
  color VARCHAR(30) DEFAULT '',
  neutered TINYINT(1) DEFAULT 0,
  vaccinated TINYINT(1) DEFAULT 0,
  health_status VARCHAR(50) DEFAULT '良好',
  care_level VARCHAR(20) DEFAULT '适中' COMMENT '轻松/适中/较高',
  found_location VARCHAR(100) NOT NULL,
  description TEXT,
  image_url VARCHAR(255) DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT '待审核' COMMENT '见 5.1',
  reject_reason VARCHAR(255) DEFAULT '',
  reporter_id BIGINT UNSIGNED NULL COMMENT '上报人 users.id',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  KEY idx_status (status),
  KEY idx_species (species),
  KEY idx_created_at (created_at),
  KEY idx_found_location (found_location),
  KEY idx_report_detect (species, found_location, created_at),
  CONSTRAINT fk_animals_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_animals_status CHECK (status IN ('待审核','待救助','治疗中','可领养','已领养','已驳回','已放归')),
  CONSTRAINT chk_animals_care CHECK (care_level IN ('轻松','适中','较高'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流浪动物档案表';

-- 2. 救助流程与费用
CREATE TABLE IF NOT EXISTS rescue_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  animal_id BIGINT UNSIGNED NOT NULL,
  stage VARCHAR(30) NOT NULL COMMENT '见 5.3',
  content TEXT NOT NULL,
  cost DECIMAL(10,2) DEFAULT 0.00,
  handler_name VARCHAR(50) DEFAULT '志愿者',
  recorder_id BIGINT UNSIGNED NULL COMMENT '记录人 users.id',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY idx_animal_id (animal_id),
  CONSTRAINT fk_rescue_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE RESTRICT,
  CONSTRAINT fk_rescue_recorder FOREIGN KEY (recorder_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_rescue_stage CHECK (stage IN ('发现登记','送医检查','手术治疗','术后康复','可领养'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='救助流程追踪表';

-- 3. 领养申请与匹配
CREATE TABLE IF NOT EXISTS adoption_apps (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  animal_id BIGINT UNSIGNED NOT NULL,
  applicant_id BIGINT UNSIGNED NOT NULL COMMENT '申请人 users.id',
  applicant_name VARCHAR(50) NOT NULL,
  contact VARCHAR(50) NOT NULL,
  housing_type VARCHAR(30) NOT NULL COMMENT '自有住房/整租合租/宿舍限制',
  pet_experience VARCHAR(30) NOT NULL COMMENT '无经验/有经验/资深养宠',
  daily_hours INT NOT NULL DEFAULT 2,
  match_score INT NOT NULL DEFAULT 0,
  match_level VARCHAR(20) DEFAULT '中匹配' COMMENT '高匹配/中匹配/需谨慎',
  match_reason VARCHAR(255) DEFAULT '',
  audit_status VARCHAR(20) NOT NULL DEFAULT '待审核' COMMENT '见 5.2',
  audit_remark VARCHAR(255) DEFAULT '',
  audited_at DATETIME NULL COMMENT '审批通过/驳回时间，统计口径用',
  follow_up_status VARCHAR(20) DEFAULT '待回访' COMMENT '待回访/已回访/异常',
  follow_up_at DATETIME NULL,
  follow_up_remark VARCHAR(255) DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  pending_uniq TINYINT GENERATED ALWAYS AS (
    CASE WHEN audit_status = '待审核' AND deleted_at IS NULL THEN 1 ELSE NULL END
  ) STORED,
  UNIQUE KEY uk_pending_app (animal_id, applicant_id, pending_uniq),
  KEY idx_animal_id (animal_id),
  KEY idx_applicant_id (applicant_id),
  KEY idx_audit_status (audit_status),
  KEY idx_follow_up (follow_up_status, follow_up_at),
  KEY idx_audited_at (audited_at),
  CONSTRAINT fk_adoption_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE RESTRICT,
  CONSTRAINT fk_adoption_applicant FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_adoption_audit CHECK (audit_status IN ('待审核','已通过','已驳回')),
  CONSTRAINT chk_adoption_follow CHECK (follow_up_status IN ('待回访','已回访','异常')),
  CONSTRAINT chk_adoption_housing CHECK (housing_type IN ('自有住房','整租合租','宿舍限制')),
  CONSTRAINT chk_adoption_exp CHECK (pet_experience IN ('无经验','有经验','资深养宠'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='领养申请表';

-- 4. 志愿与物资记录
CREATE TABLE IF NOT EXISTS volunteers_donations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  record_type VARCHAR(20) NOT NULL COMMENT '志愿/物资',
  title VARCHAR(100) NOT NULL,
  participant_or_donor VARCHAR(60) NOT NULL,
  contact VARCHAR(50) DEFAULT '',
  quantity INT NOT NULL DEFAULT 1,
  flow_type VARCHAR(20) DEFAULT '登记' COMMENT '报名/捐赠/消耗',
  remark VARCHAR(255) DEFAULT '',
  user_id BIGINT UNSIGNED NULL COMMENT '提交人 users.id',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  KEY idx_record_type (record_type),
  KEY idx_flow_type (flow_type),
  CONSTRAINT fk_vd_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT chk_vd_record CHECK (record_type IN ('志愿','物资')),
  CONSTRAINT chk_vd_flow CHECK (flow_type IN ('报名','捐赠','消耗'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='志愿与物资记录表';