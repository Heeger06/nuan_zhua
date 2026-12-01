# 暖爪流浪动物智能登记与救助系统
## 1. 真相源与优先级
- 业务定义（字段、枚举、权重、接口契约、分阶段计划、错误码表）**一律以 `docs/spec.md` 为准**，本文件不重复。
- 每次任务先读 `docs/spec.md` 相关章节；spec 缺失或与本文件冲突，**以 spec 为准**，并在回复中指出本文件需修的位置；仍不确定则先提问。
- **文档对齐闭环**：spec 附录 A 是对齐状态表（`已同步 / 待同步 / 不适用`）。AI 仅在发现**未列在附录 A 的新漂移**时提示；已列项不重复报告。`待同步` 项由人在每轮迭代末一次性清零或显式挂起。
- `AGENTS.md` 与 `docs/spec.md` 由人维护，AI 不得修改。
- 优先级：**用户本次指令 > `docs/spec.md` > 本文件**。
## 2. 技术栈与边界
- 依赖白名单：前端 Vue3/Vite/Router/Pinia/ElementPlus/ECharts/Axios；后端 Express/CORS/mysql2/bcryptjs/jsonwebtoken/Joi/morgan/multer；DB MySQL8 `utf8mb4`。
- **不得引入白名单外依赖**，确需先说明理由等人确认。
- 首期不做：支付、IM、对象存储、SSR、MQ、复杂 RBAC/动态菜单、外部 AI 模型/图像识别/哈希去重、独立回访表与定时任务、领养通过后批量自动驳回其他申请。
- 目录骨架（新增文件必须落位）：
     
- 后端分层：routes 只收参分发 → middleware 鉴权/校验 → services 业务 → dao SQL → rules 纯函数（`matchRule.js` 无 DB 依赖）。
- 前端：接口统一走 `api/` + `utils/request.js` 拦截器；全局态用 Pinia；**禁止组件内裸 axios、禁止硬编码状态枚举**（统一 `constants/`）。

## 3. 接口与鉴权红线

- 响应恒为 `{ code, message, data }`；**错误码表以 spec 8.1 为唯一真相源**，本文件不重复（原 3.1 表已移至 spec 8.1）。
- 前端拦截器：401 清 Token 跳登录；`code!==200` 统一 `ElMessage`。
- 密码 `bcryptjs` 加盐（10 轮），**严禁明文/返回 `password_hash`**；密码 ≥6 位。
- 注册默认 `user`；**角色提升只能 admin 调 `PATCH /api/users/:id/role`**，不允许降级最后一个 admin。
- JWT `expiresIn=7d`，payload 仅 `{id, role}`；登出仅前端清 Token，不做黑名单。
- **角色变更生效**：旧 token 内 `role` 至多存活 7d。admin 专属接口（审核、审批、放归、角色变更、统计）在中间件对 `users.role` 做 DB 回查，与 token 内 `role` 不一致 → 40101，提示重新登录。非 admin 接口不强制回查（接受 7d 延迟）。
- 权限矩阵见 spec 3.2；后台操作（审核/审批/放归/统计/角色变更/回访）必须校验 admin；救助录入需 volunteer/admin；`POST /api/activities` 的 `flow_type='消耗'` 需 volunteer/admin（详见 spec 3.2）。

## 4. 数据库红线

- 建表 `server/sql/schema.sql`、种子 `seed.sql`；表结构变更同步 schema 并说明影响。
- 主键 `BIGINT UNSIGNED AUTO_INCREMENT`；时间 `DATETIME`，必要时 `updated_at ... ON UPDATE CURRENT_TIMESTAMP`。
- **时区落地**：mysql2 连接池必须设置 `timezone: 'Z'`；库内按 UTC 存储，前端格式化展示；禁止在 SQL 中用本地时区函数做业务判断。仅写"UTC 存"而不配连接池视为未落地。
- 软删除：`animals`、`adoption_apps`、`volunteers_donations` 用 `deleted_at`（查询默认过滤）；`rescue_logs` 不软删。
- 外键一律 `ON DELETE RESTRICT`，**不用 CASCADE**；联动靠事务 + 条件更新。
- 枚举字段必须加 `CHECK` 约束（`animals.status`、`adoption_apps.audit_status/follow_up_status`、`rescue_logs.stage`、`volunteers_donations.record_type/flow_type`、`users.role`）。
- `adoption_apps` 必须保留生成列 `pending_uniq` 与唯一索引 `uk_pending_app`，保证"同动物同申请人至多一条待审核"；创建申请时的唯一键冲突捕获后返回 40901，不依赖"先查后插"。
- 索引与种子数据要求见 spec 7.1/7.3，建表时必须一并落。

## 5. 业务硬约束

### 5.1 状态机（枚举以 spec 5 节为准，不得造同义词）

- 动物：`待审核/待救助/治疗中/可领养/已领养/已驳回/已放归`（**无"救助中"，用"治疗中"**）。
- 领养：`待审核/已通过/已驳回`（**无"面谈中"**）。
- 回访：`待回访/已回访/异常`。
- 上报初始 `待审核`；审核通过 `targetStatus` 默认 `待救助`，可选 `可领养`；驳回必填 `reject_reason`。
- 终态 `已领养/已驳回/已放归` 不再流转；**驳回不允许改回 `待审核`**，如需重审另起档案（服务端生成新 `code`，不复用旧编号）。
- 不得跳步（如 `待审核` → `已领养`），service 层前置校验。
- **前端锁死**：`已驳回` 详情页隐藏编辑/重新提交入口，展示 `reject_reason` 与引导文案；不得提供任何把 `已驳回` 改回 `待审核` 的按钮。
- **放归**：仅 `PATCH /api/animals/:id/release` 触发，仅 admin，仅 `可领养` 可放归。

### 5.2 事务与并发

- 新增救助记录 + 更新动物状态：**同一事务**，且先 `SELECT ... FOR UPDATE` 锁动物行；"源状态 × stage"合法性以 spec 5.3 矩阵为准，非法 → 40901。
- 领养审批：**事务 + 条件更新** `UPDATE animals SET status='已领养' WHERE id=? AND status='可领养'`，`affectedRows=0` → 回滚返 40901。
- 动物审核：条件更新 `WHERE status='待审核'`；放归：条件更新 `WHERE status='可领养' AND deleted_at IS NULL`。
- 领养审批通过后，同动物其他 `待审核` 申请**不自动处理**，由管理员手动驳回；前端可提示，但不新增批量接口。

### 5.3 幂等与匹配

- 匹配分**必须服务端计算**，权重/阈值/`match_reason` 见 spec 6 节，落 `rules/matchRule.js` 纯函数；**不接受前端传分**。`care_level` 取自 `animals.care_level`，不进入申请表单。
- 重复上报：同 `species`+`found_location`+24h 内非驳回且未软删 → 40901，`force=true` 可跳过。
- 同一 `applicant_id` 对同一 `animal_id` 已有 `待审核` 申请 → 40901（由 `uk_pending_app` 兜底，捕获唯一键冲突返回）。
- 前端提交后按钮置 loading 禁用。

## 6. 变更边界与 DoD

- 只改本次任务相关文件；**单次 diff >5 文件或涉及表结构/鉴权中间件先说明**。发现范围外 bug 或前后端字段不一致：**不擅自改**，在"发现的问题"中列出。
- 交付必须附：
  1. 改动文件清单（每文件一句话）；
  2. 接口 `curl`（成功 + 至少一条 401/403/409 失败用例）；
  3. schema 变更说明（如涉及）；
  4. 前端访问路径与操作步骤；
  5. "未做/已知限制"。
- 闭环自测至少跑通：上报→审核通过→救助记录→可领养→申请（比对 spec 6 节手算分）→审批通过→二次审批返 409→回访更新→可领养动物放归→统计更新。
