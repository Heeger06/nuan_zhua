# 基于Vue.js与Node.js的暖爪流浪动物智能登记与救助系统的设计与实现

---

## 0. 文档信息与定位

- **文档角色**：本文件是业务范围、字段定义、状态枚举、接口契约的**唯一真相源**。
- **与 AGENTS.md 的关系**：工程行为与红线以 `AGENTS.md` 为准；业务定义以本文件为准。两者重叠且不一致时，**以本文件为准**，并需回头修正 `AGENTS.md`（见附录 A）。
- **版本**：v1.1；维护人：项目负责人；AI 不得修改本文件。本修订稿由 AI 按用户指令产出，须经人审核后落地。
- 若本文件缺失某项定义，AI 应先停下提问，不得自行编造字段或枚举。

### v1.1 变更摘要

1. 附录 A 改为"对齐状态表"，每条标注 `已同步 / 待同步 / 不适用`，删除对不存在章节的引用（原第 7 条）。
2. 错误码表内联至 8.1，AGENTS 反向引用本文件。
3. 补 `PATCH /api/animals/:id/release`（放归）与 `PATCH /api/adoptions/:id/follow-up`（回访更新）两个接口；种子数据覆盖全部 7 个动物状态。
4. 5.3 救助联动补全"源状态 × stage"合法性矩阵；8.2 C 校验写死。
5. `adoption_apps` 增加生成列唯一索引，保证"同动物同申请人至多一条待审核"；增加 `audited_at` 字段，统计口径据此。
6. 6 节补"定位声明、权重依据、申请人/动物两侧拆分、默认排序契约"。
7. `POST /api/activities` 权限拆行："消耗"仅 volunteer/admin。
8. 5.1 补"已驳回"前端锁死约束与 `animals.code` 编号生成策略。
9. 统计 `monthlyTrend` 时间口径定死。
10. 7.1 补 UTC 存储约定、CHECK 约束、并发约束。

---

## 1. 题目与选题依据

### 1.1 题目

基于 Vue.js 与 Node.js 的暖爪流浪动物智能登记与救助系统的设计与实现

### 1.2 选题依据

城市及社区内流浪动物数量不断增加，传统信息记录多依赖线下人工登记与零散社交群转发，存在档案信息零散、救助进度难以追踪、领养人条件缺乏评估以及统计汇总繁琐等问题。针对上述现状，结合软件工程规范、前端交互技术与轻量后端服务，本课题拟设计并实现一套面向救助人员、普通市民与管理员的流浪动物智能登记与救助系统。系统通过规范的数据结构与清晰的业务流程，将档案管理、上报审核、救助跟进、领养匹配、志愿物资登记与数据可视化整合到统一平台中，既能提升日常登记与审核的规范性，又能通过领养加权匹配与多维筛选提升用户的查找与领养体验，具有较强的实用性与可行性。

---

## 2. 功能范围

### 2.1 首期做

1. **账号与角色**：注册、登录、JWT 鉴权、`user` / `volunteer` / `admin` 三角色。
2. **流浪动物电子档案**：录入、列表、详情、多条件筛选、关键词搜索。
3. **上报发布与审核**：登录用户上报（初始 `待审核`），管理员审核通过/驳回，驳回记录原因。
4. **救助流程追踪**：救助记录时间线、阶段更新、费用明细；新增记录与动物状态联动（事务）。
5. **领养申请与规则匹配**：提交申请、服务端规则打分、管理员审批、通过后联动动物为 `已领养`（条件更新防并发）。
6. **志愿服务与物资登记**：活动报名、物资捐赠/消耗登记与记录查询。
7. **可视化统计**：状态分布、物种占比、月度趋势。
8. **轻量回访**：领养通过后由管理员设置回访日期与备注，并可将回访状态在 `待回访 / 已回访 / 异常` 间更新；列表可筛选。
9. **放归登记**：管理员可将 `可领养` 动物标记为 `已放归`。

### 2.2 首期不做（明确排除，避免 AI 自行扩展）

- 在线支付、即时通讯、对象存储、SSR、消息队列、模型训练。
- 复杂 RBAC / 细粒度权限表 / 动态菜单配置。
- 外部 AI 模型调用、图像识别、图像哈希去重（见第 10 节）。
- 独立回访表与定时任务（回访仅用 `adoption_apps` 的 `follow_up_*` 三字段承载）。
- 用户自助申请成为 `volunteer`（由管理员在后台提升）。
- 领养审批通过后，同动物其他待审核申请的**自动批量驳回**（首期由管理员手动处理，见 8.2 D）。

### 2.3 六个核心模块与表的映射

|模块|主要表|主要接口|
|---|---|---|
|1 电子档案|`animals`|`GET /api/animals`、`GET /api/animals/:id`|
|2 上报与审核|`animals`|`POST /api/animals/report`、`PATCH /api/animals/:id/audit`、`PATCH /api/animals/:id/release`|
|3 救助追踪|`rescue_logs`、`animals`|`GET /api/rescues/:animalId`、`POST /api/rescues`|
|4 领养与匹配|`adoption_apps`、`animals`|`POST /api/adoptions`、`PATCH /api/adoptions/:id/audit`、`PATCH /api/adoptions/:id/follow-up`|
|5 志愿与物资|`volunteers_donations`|`GET /api/activities`、`POST /api/activities`|
|6 可视化统计|聚合查询|`GET /api/statistics`|

> 模块 2 原文"审核通过后发布至待救助或**待领养**列表"中的"待领养"**统一改为 `可领养`**，不再单独定义 `待领养`。

---

## 3. 角色与权限

### 3.1 角色定义

|角色|获取方式|职责|
|---|---|---|
|`user`|注册默认|浏览档案、上报动物、提交领养申请、报名志愿/登记捐赠|
|`volunteer`|由 `admin` 在后台提升|在 `user` 基础上，可录入救助记录、登记物资消耗|
|`admin`|由已有 `admin` 提升|审核动物、审批领养、放归、提升角色、查看统计、设置/更新回访|

### 3.2 权限矩阵

|接口|未登录|user|volunteer|admin|
|---|---|---|---|---|
|`POST /api/auth/register` / `login`|✅|✅|✅|✅|
|`GET /api/auth/me`|❌|✅|✅|✅|
|`GET /api/animals` / `:id`|✅|✅|✅|✅|
|`POST /api/animals/report`|❌|✅|✅|✅|
|`PATCH /api/animals/:id/audit`|❌|❌|❌|✅|
|`PATCH /api/animals/:id/release`|❌|❌|❌|✅|
|`GET /api/rescues/:animalId`|✅|✅|✅|✅|
|`POST /api/rescues`|❌|❌|✅|✅|
|`POST /api/adoptions`|❌|✅|✅|✅|
|`GET /api/adoptions`|❌|仅本人|仅本人|全部|
|`PATCH /api/adoptions/:id/audit`|❌|❌|❌|✅|
|`PATCH /api/adoptions/:id/follow-up`|❌|❌|❌|✅|
|`GET /api/activities`|✅|✅|✅|✅|
|`POST /api/activities`（`flow_type`=`报名`/`捐赠`）|❌|✅|✅|✅|
|`POST /api/activities`（`flow_type`=`消耗`）|❌|❌|✅|✅|
|`GET /api/statistics`|❌|❌|❌|✅|
|`POST /api/upload`|❌|✅|✅|✅|
|`PATCH /api/users/:id/role`|❌|❌|❌|✅|

未登录访问受限接口返回 HTTP 401 / 业务码 40101；角色不足返回 403 / 40301。

> **角色变更生效时机**：JWT `payload` 仅含 `{id, role}`，`expiresIn=7d`。角色提升/降级后，旧 token 内 `role` 至多存活 7 天。为保证安全，admin 专属接口（审核、审批、放归、角色变更、统计）在中间件对 `users.role` 做一次 DB 回查，与 token 内 `role` 不一致时返回 40101 并提示重新登录（见 AGENTS 3）。

---

## 4. 技术栈

- **前端**：Vue 3 + Vite + Vue Router + Pinia + Element Plus + ECharts + Axios。
- **后端**：Node.js + Express + CORS + mysql2 + bcryptjs + jsonwebtoken + Joi + morgan + multer。
- **数据库**：MySQL 8.0，`utf8mb4`，连接池；**连接池 `timezone: 'Z'`，库内 `DATETIME` 一律按 UTC 读写，前端负责本地时区格式化**。
- **智能模块**：规则权重匹配打分（第 6 节），无外部模型。
- **上传**：本地 `server/uploads/`，≤5MB，jpg/png/webp，文件名 `uuid.ext`，静态路径 `/uploads`。

---

## 5. 状态机（定稿，不得新增同义词）

### 5.1 动物状态 `animals.status`

枚举：`待审核` / `待救助` / `治疗中` / `可领养` / `已领养` / `已驳回` / `已放归`

- 审核通过时 `targetStatus` 默认 `待救助`；若动物健康无需救助，管理员可选 `可领养`。
- 不允许跳步（如 `待审核` 直接 `已领养`）；后端在 service 层校验。
- `已领养`、`已驳回`、`已放归` 为终态，不再流转（驳回后如需重审，另起新档案）。
- **放归入口**：`PATCH /api/animals/:id/release`，仅 admin，仅 `可领养` 可放归（条件更新 `WHERE status='可领养'`）。
- **前端约束（已驳回）**：`已驳回` 详情页隐藏"编辑 / 重新提交 / 审核"等入口，展示 `reject_reason` 与引导文案"该档案已驳回，如需重新上报请新建档案"。前端不得提供任何把 `已驳回` 改回 `待审核` 的按钮。
- **编号策略（重审新建）**：`animals.code` 由服务端生成，格式 `PZ-YYYY-NNN`（年内递增，生成冲突自动重试）。驳回后新建档案**重新生成新编号**，不复用旧编号。

### 5.2 领养申请状态 `adoption_apps.audit_status`

枚举：`待审核` / `已通过` / `已驳回`

- 原 AGENTS.md 中的"面谈中"**删除**，首期不做面谈子状态。
- 审批通过或驳回时写入 `audited_at`（用于统计口径）。

### 5.3 救助阶段 `rescue_logs.stage`

枚举：`发现登记` / `送医检查` / `手术治疗` / `术后康复` / `可领养`

**合法性矩阵（源状态 × stage）**：

| 源动物状态 | 发现登记 | 送医检查/手术治疗/术后康复 | 可领养 |
|---|---|---|---|
| `待审核` | ❌ | ❌ | ❌ |
| `待救助` | ✅（状态不变） | ✅（→`治疗中`） | ❌（跳步） |
| `治疗中` | ✅（状态不变） | ✅（自环，状态不变） | ✅（→`可领养`） |
| `可领养` | ✅（状态不变） | ❌（不可回退） | ❌（状态不变） |
| `已领养` / `已驳回` / `已放归` | ❌ | ❌ | ❌ |

- 非法组合统一返回 40901，message 说明"当前动物状态不允许登记该救助阶段"。
- 表外组合以本节为准，实现不得自行放宽。

### 5.4 回访状态 `adoption_apps.follow_up_status`

枚举：`待回访` / `已回访` / `异常`；默认 `待回访`。仅 `已通过` 的申请可设置回访。

- **更新入口**：`PATCH /api/adoptions/:id/follow-up`（仅 admin），可更新 `follow_up_status`、`follow_up_at`、`follow_up_remark` 三项中任意子集。
- 非 `已通过` 的申请调用该接口返回 40901。

---

## 6. 匹配打分规则（`rules/matchRule.js`）

### 6.0 定位与依据（新增，答辩必答）

- **定位**：规则打分**辅助人工审核，不替代决策**。其价值在于：① 把无序申请池变成按分排序的优先队列；② 每一分带 `match_reason`，可解释、可追溯；③ 多维权衡（住房、经验、陪伴、照护难度）是领养评估的通行维度，单维硬筛（如只按"是否有房"过滤）无法表达"综合评估"。
- **与条件筛选的区别**：条件筛选是**硬过滤**（符合/不符合），打分是**软排序**（都符合者之间排优先级）+ **可解释**（每分附 reason）+ **多维权衡**。
- **权重依据**：四维取自宠物领养评估通行维度；权重按"稳定性（住房 30）> 经验（25）≈ 陪伴（25）> 难度匹配（20）"排序；阈值按经验分档——`≥80` 可优先安排面谈，`60–79` 正常排队，`<60` 建议重点访谈。权重与阈值均为首期经验值，修改需同步本节并附理由。

### 6.1 权重表（合计 100）

**申请人侧（`applicant`）**

|维度|取值|得分|
|---|---|---|
|居住环境 `housing_type`|自有住房 / 整租合租 / 宿舍限制|30 / 15 / 0|
|养宠经验 `pet_experience`|资深养宠 / 有经验 / 无经验|25 / 15 / 0|
|每日陪伴 `daily_hours`|≥4 / 2–3 / <2|25 / 15 / 0|

**动物侧（`animal`）**

|维度|取值|得分|
|---|---|---|
|照护难度 `care_level`|轻松 / 适中 / 较高|20 / 10 / 0|

> `care_level` 取自 `animals.care_level`，由申请关联的动物档案决定，**不进入 `adoption_apps` 表，也不由申请表单提交**。

### 6.2 等级与说明

- `match_score ≥ 80` → `高匹配`；`60–79` → `中匹配`；`< 60` → `需谨慎`。
- `match_reason` 由命中项拼接，例如：`自有住房(+30)；有经验(+15)；每日陪伴2-3小时(+15)；照护难度适中(+10)`。
- 规则为纯函数，输入 `(applicant, animal)`，输出 `{ match_score, match_level, match_reason }`，不访问数据库，便于单测与答辩说明。
- 权重集中在本节对应常量，修改需同步更新本文件。

### 6.3 列表排序契约

- `GET /api/adoptions` 管理端（admin）默认排序：`match_score DESC, created_at ASC`；支持 `sort=match_score|created_at` 与 `order=asc|desc` 覆盖默认。
- 用户本人列表（user/volunteer）默认排序：`created_at DESC`。
- 前端"按分排序"即调用上述默认排序，不在前端二次排序。

---

## 7. 数据库设计

### 7.1 通用约定

- 主键 `BIGINT UNSIGNED AUTO_INCREMENT`；其中 **`users` 表自增起始值为 `2428524000`**（新用户按注册时间先后从 `2428524000` 起逐个递增 1）。
- 时间 `DATETIME`，默认 `CURRENT_TIMESTAMP`；需要更新时间的表加 `updated_at ... ON UPDATE CURRENT_TIMESTAMP`。
- **时区**：连接池设置 `timezone: 'Z'`；库内一律按 UTC 存储，前端格式化展示。禁止在 SQL 层使用 `NOW()` 之外的本地时区函数做业务判断。
- `animals`、`adoption_apps`、`volunteers_donations` 使用 `deleted_at` 软删除，查询默认 `deleted_at IS NULL`；`rescue_logs` 为流水，不软删。
- 外键统一 `ON DELETE RESTRICT`（业务不物理删除，软删除替代 CASCADE）。
- **枚举约束**：`animals.status`、`adoption_apps.audit_status`、`follow_up_status` 加 `CHECK` 约束，DB 层兜底。
- **并发约束**：`adoption_apps` 用生成列 + 唯一索引保证"同一 `animal_id` + `applicant_id` 至多一条 `待审核`"，见 7.2。
- 建表 SQL 落 `server/sql/schema.sql`，种子数据落 `server/sql/seed.sql`。

### 7.2 建表 SQL

```sql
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
) ENGINE=InnoDB AUTO_INCREMENT=2428524000 DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='流浪动物档案表';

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='救助流程追踪表';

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
  -- 生成列：待审核且未软删 = 1，否则 NULL；配合唯一索引保证"同动物同申请人至多一条待审核"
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='领养申请表';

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='志愿与物资记录表';

```


### 7.3 种子数据（`seed.sql`）


- `users`：3 条 —— 种子账号显式指定 `id` 为 `1 / 2 / 3`（`admin/123456`、`volunteer01/123456`、`user01/123456`），表自增起点设为 `2428524000`，确保前台首位新注册用户起 `id` 严格从 `2428524000` 按注册先后递增 1。
    
- `animals`：**8 条**，覆盖全部 7 个状态 —— `待审核`×1、`待救助`×1、`治疗中`×1、`可领养`×2、`已领养`×1、`已驳回`×1（含 `reject_reason` 示例）、`已放归`×1。
    
- `rescue_logs`：3 条，关联 `治疗中` 与 `可领养` 的动物。
    
- `adoption_apps`：3 条 —— 一条高匹配（自有住房/资深/≥4h/轻松，`已通过`，含 `audited_at` 与回访字段）、一条需谨慎（宿舍限制/无经验/<2h/较高，`待审核`）、一条 `已通过` 且 `follow_up_status='已回访'`（覆盖回访筛选演示）。
    
- `volunteers_donations`：3 条，覆盖志愿报名、物资捐赠、物资消耗。
## 8. 接口契约

### 8.1 通用约定

- 响应：`{ code, message, data }`。
    
- **错误码表（唯一真相源，AGENTS 引用本节）**：
    

|场景|HTTP|code|
|---|---|---|
|成功|200|200|
|参数错|400|40001|
|未登录|401|40101|
|无权限|403|40301|
|不存在|404|40401|
|业务冲突|409|40901|
|服务端异常|500|50001|

- 分页参数：`page`（默认 1）、`pageSize`（默认 10，最大 50）；分页响应 `data: { list: [], total, page, pageSize }`。
    
- 鉴权：除注册/登录/公开查询外，均需 `Authorization: Bearer <token>`。
    
- 字段名与第 7 节表字段一致，接口层使用 snake_case。
    

### 8.2 接口清单

**A. 认证**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|POST|`/api/auth/register`|公开|`username, password, nickname?, phone?`|`{ id, username, role }`|
|POST|`/api/auth/login`|公开|`username, password`|`{ token, user: { id, username, nickname, role } }`|
|GET|`/api/auth/me`|登录|—|`{ id, username, nickname, phone, role }`|
|PATCH|`/api/users/:id/role`|admin|`role: 'user'\|'volunteer'\|'admin'`|`{ id, role }`|

- 注册密码 ≥6 位；用户名重复返回 40901。
- 注册成功后响应 `data.id` 返回分配的递增 ID（`2428524000` 起），前端跳转登录前通过 `ElMessage.success` 提示“注册成功，您的用户 ID 为：{id}”。
    
- `PATCH /api/users/:id/role` 不允许把最后一个 admin 降级（返回 40901）。
    
- 角色变更后，旧 token 在有效期内仍携带旧 `role`；admin 敏感接口中间件对 `users.role` 做 DB 回查，不一致返回 40101，提示重新登录。
    

**B. 动物档案与审核**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|GET|`/api/animals`|公开|query: `status?, species?, keyword?, page, pageSize`|分页；项含 `id, code, name, species, breed, gender, age_stage, color, care_level, health_status, image_url, status, found_location, created_at`|
|GET|`/api/animals/:id`|公开|—|上述字段 + `description, reject_reason, rescues: []`|
|POST|`/api/animals/report`|登录|`name, species, breed?, gender?, age_stage?, color?, neutered?, vaccinated?, health_status?, care_level?, found_location, description?, image_url?`|`{ id, code, status: '待审核' }`|
|PATCH|`/api/animals/:id/audit`|admin|`action: 'approve'\|'reject', targetStatus?: '待救助'\|'可领养', reject_reason?`|`{ id, status }`|
|PATCH|`/api/animals/:id/release`|admin|—|`{ id, status: '已放归' }`|

- `report` 重复检测：同 `species` + 同 `found_location` + 24h 内存在 `status != '已驳回'` 且 `deleted_at IS NULL` 的记录 → 返回 40901，message 提示"疑似重复上报，确认后请带 force=true 重试"；`force=true` 时跳过检测。
    
- `code` 由服务端生成（`PZ-YYYY-NNN`，年内递增，冲突重试），前端不得传入。
    
- `audit`：`approve` 时 `targetStatus` 默认 `待救助`；`reject` 时 `reject_reason` 必填；仅 `待审核` 状态可审核（条件更新 `WHERE status='待审核'`，影响行数 0 → 40901）。
    
- `release`：仅 `可领养` 可放归（条件更新 `WHERE status='可领养' AND deleted_at IS NULL`，影响行数 0 → 40901）；已是终态返回 40901。
    
- `GET /api/animals/:id` 的 `rescues` 数组与 `GET /api/rescues/:animalId` 返回结构**完全一致**（同一 DAO 查询），避免两处口径漂移。
    

**C. 救助流程**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|GET|`/api/rescues/:animalId`|公开|—|按 `created_at` 升序的数组|
|POST|`/api/rescues`|volunteer/admin|`animal_id, stage, content, cost?, handler_name?`|`{ id, animal_status }`|

- `POST` 事务流程：`SELECT ... FOR UPDATE` 锁动物行 → 按 5.3 矩阵校验"源状态 × stage"合法性（非法 → 回滚 40901）→ 插入 `rescue_logs` → 按 5.3 联动表更新 `animals.status` → 提交。
    
- 动物不存在、已软删、或处于终态 → 40901；`待审核` 状态新增任何记录 → 40901。
    

**D. 领养申请与审批**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|POST|`/api/adoptions`|登录|`animal_id, applicant_name, contact, housing_type, pet_experience, daily_hours`|`{ id, match_score, match_level, match_reason }`|
|GET|`/api/adoptions`|user 本人 / admin 全部|query: `audit_status?, animal_id?, follow_up_status?, sort?, order?, page, pageSize`|分页|
|PATCH|`/api/adoptions/:id/audit`|admin|`action: 'approve'\|'reject', audit_remark?, follow_up_at?`|`{ id, audit_status, animal_status }`|
|PATCH|`/api/adoptions/:id/follow-up`|admin|`follow_up_status?, follow_up_at?, follow_up_remark?`（至少一项）|`{ id, follow_up_status, follow_up_at, follow_up_remark }`|

- `POST` 校验：动物存在且 `status='可领养'`；同一 `applicant_id` 对同一 `animal_id` 无 `待审核` 申请（**由唯一索引 `uk_pending_app` 兜底，冲突捕获返回 40901**）；匹配分由服务端计算后入库，**不接受前端传分**。
    
- `audit approve` 必须事务 + 条件更新：`UPDATE animals SET status='已领养' WHERE id=? AND status='可领养'`，`affectedRows=0` → 回滚并返回 40901；同时更新 `adoption_apps.audit_status='已通过'`、`audited_at=NOW()`；`follow_up_at` 为空则默认 `NOW() + 7 天`。
    
- `audit reject` 更新 `audit_status='已驳回'`、`audited_at=NOW()`、`audit_remark`。
    
- **同动物其他待审核申请**：审批通过后**不自动处理**，其余 `待审核` 申请保持原状，由管理员手动逐条驳回；前端管理列表在动物已领养时应给出"该动物已领养，建议驳回其余申请"的提示（提示文案前端实现，不新增接口）。
    
- `follow-up`：仅 `audit_status='已通过'` 的申请可调用，否则 40901；更新后 `follow_up_status` 必须命中 5.4 枚举。
    
- `GET` 排序：admin 默认 `match_score DESC, created_at ASC`，`sort`/`order` 可覆盖；user 本人默认 `created_at DESC`（见 6.3）。
    

**E. 志愿与物资**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|GET|`/api/activities`|公开|query: `record_type?, flow_type?, page, pageSize`|分页|
|POST|`/api/activities`|登录（`消耗` 需 volunteer/admin，见 3.2）|`record_type: '志愿'\|'物资', title, participant_or_donor, contact?, quantity?, flow_type: '报名'\|'捐赠'\|'消耗', remark?`|`{ id }`|

- `flow_type='消耗'` 时中间件校验角色，`user` 调用返回 40301。
    
- 其余 `flow_type` 登录即可。
    

**F. 统计与上传**

|方法|路径|权限|请求|响应 data|
|---|---|---|---|---|
|GET|`/api/statistics`|admin|—|`{ statusDistribution: [{status,count}], speciesDistribution: [{species,count}], monthlyTrend: [{month,reports,adoptions}] }`|
|POST|`/api/upload`|登录|multipart `file`|`{ url: '/uploads/xxx.jpg' }`|

- **统计口径**：
    
    - `statusDistribution`：`animals` 全量（`deleted_at IS NULL`）按 `status` 分组。
        
    - `speciesDistribution`：`animals` 全量（`deleted_at IS NULL`）按 `species` 分组。
        
    - `monthlyTrend.reports`：按 `animals.created_at` 所在 UTC 月份统计上报量（含全部状态）。
        
    - `monthlyTrend.adoptions`：按 `adoption_apps.audited_at` 所在 UTC 月份且 `audit_status='已通过'` 统计领养通过量。
        
    - `month` 格式 `YYYY-MM`，默认返回最近 6 个月（含当月），无数据月份补 0。
        

### 8.3 关键响应示例

`POST /api/adoptions` 成功：

json

{
  "code": 200,
  "message": "ok",
  "data": {
    "id": 12,
    "match_score": 85,
    "match_level": "高匹配",
    "match_reason": "自有住房(+30)；资深养宠(+25)；每日陪伴≥4小时(+25)；照护难度适中(+10)"
  }
}

`PATCH /api/adoptions/12/audit` 并发冲突：

json

{ "code": 40901, "message": "该动物当前不可领养，可能已被其他申请占用", "data": null }

`POST /api/adoptions` 重复待审核冲突：

json

{ "code": 40901, "message": "您对该动物已有待审核申请，请勿重复提交", "data": null }

---

## 9. 分阶段计划

### 第一阶段：环境与建库

1. 安装 Node.js LTS、MySQL 8.0、VS Code、Apifox/Postman；验证 `node -v`、`npm -v`、MySQL 服务。
    
2. 创建库 `warm_paw`（`utf8mb4`）；执行 `schema.sql` 建 5 张表（含 CHECK 与生成列唯一索引）；执行 `seed.sql` 插入种子数据。
    
3. **完成标志**：5 张表外键正常，CHECK 约束与 `uk_pending_app` 生效，种子数据可查（8 条动物覆盖全部 7 状态），`users` 含 3 个角色账号。
    

### 第二阶段：后端与接口

1. 初始化 Express 项目，安装白名单依赖；配置连接池（`timezone: 'Z'`）、CORS、morgan、统一响应与错误处理中间件。
    
2. 实现 `middleware/auth.js`（JWT 校验 + 角色校验 + admin 接口 DB 回查）与 `middleware/upload.js`（multer）。
    
3. 按第 8 节实现 A–F 六组接口；匹配逻辑落 `rules/matchRule.js`；救助、领养审批、放归使用事务与条件更新；`POST /api/rescues` 使用 `SELECT ... FOR UPDATE`。
    
4. **完成标志**：Apifox 跑通全部接口；401/403/409 分支有对应返回；重复上报、重复领养、非法救助阶段、终态放归可复现拦截。
    

### 第三阶段：前端 6 模块 + 登录

1. Vite 创建 Vue 3 项目，装 Router/Pinia/Element Plus/ECharts/Axios；封装 `utils/request.js`（Token 注入、401 跳登录、业务码统一提示）与 Pinia 用户 store；时间统一格式化展示。
    
2. 实现登录/注册页、路由守卫与角色菜单（admin 才显示审核、统计、角色管理、放归、回访）。
3. **左下角用户信息展示**：已登录状态下，在系统侧边栏/布局**左下角**固定展示当前用户的 `nickname`、角色标签及 `ID: {user.id}`（从 Pinia 读取，支持点击一键复制 ID），方便普通用户查看及提供给管理员进行角色管理。
    
4. 开发 6 个模块页面：
    
    - 档案：卡片/列表 + 筛选 + 详情抽屉（含救助时间线）；`已驳回` 状态锁死编辑入口并展示 `reject_reason` 与引导文案。
        
    - 上报与审核：前台表单校验 + 图片上传；后台待审核列表 + 通过/驳回（二次确认）。
        
    - 救助追踪：Timeline + 新增记录表单（volunteer/admin 可见，非法阶段前端预禁用）。
        
    - 领养与匹配：申请表单 + 提交后展示分数/等级/说明；后台列表按分排序（调用 6.3 默认排序）+ 审批 + 回访设置/更新。
        
    - 志愿与物资：登记表单（`消耗` 仅 volunteer/admin 可见）+ 记录表。
        
    - 统计：ECharts 三图 + 窗口自适应。
        
5. **完成标志**：6 页路由顺畅、无控制台报错、空状态与 loading 完整、驳回有二次确认、`已驳回` 无重新提交入口。
    

### 第四阶段：联调与收尾

1. 跑通闭环：`user 上报` → `admin 审核为可领养` → `user 提交申请得匹配分` → `admin 审批通过（动物已领养，二次审批返回 409）` → `设置回访并更新为已回访` → `可领养动物放归` → `统计更新`。
    
2. 补 loading、空占位、二次确认；清理调试数据，保留一套演示数据并录制演示视频。
    
3. 整理功能结构图、业务流程图、ER 图、核心代码与截图，完成论文。
    

---

## 10. AI 能力边界（明确，避免 AI 接外部模型或写空壳）

|能力|首期实现方式|明确不做|
|---|---|---|
|品种识别|用户从下拉框选择 `breed`，允许"中华田园/未知/其他"|不调用图像识别 API，不新增 AI 依赖|
|重复检测|规则检测：同 `species` + 同 `found_location` + 24h 内非驳回且未软删记录；`force=true` 可跳过|不做图像哈希、不做感知哈希|
|领养匹配|`matchRule.js` 规则权重打分（第 6 节），定位为辅助排序与可解释依据|不做机器学习排序、不做个性化推荐模型|
|知识问答|不做|不做 FAQ 检索或大模型问答|

- 若后续要接入真实图像识别或外部模型，**另开任务并先更新本文件**，不得在现有任务中擅自扩展。