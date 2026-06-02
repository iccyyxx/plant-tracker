-- ============================================================
-- 植物生长轨迹记录器 - 数据库初始化脚本
-- MySQL 8.x
-- ============================================================

CREATE DATABASE IF NOT EXISTS plant_tracker
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE plant_tracker;

-- -----------------------------------------------------------
-- 用户表（预留，MVP 阶段可使用默认用户）
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid        VARCHAR(64)  NOT NULL DEFAULT 'default_user' COMMENT '微信 openid',
  nickname      VARCHAR(64)  DEFAULT NULL,
  avatar_url    VARCHAR(512) DEFAULT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_openid (openid)
) ENGINE=InnoDB COMMENT='用户表';

INSERT INTO users (openid, nickname) VALUES ('default_user', '默认用户')
  ON DUPLICATE KEY UPDATE nickname = nickname;

-- -----------------------------------------------------------
-- 植物档案表（支持母本-子代扦插关系）
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS plants (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL DEFAULT 1 COMMENT '所属用户',
  nickname            VARCHAR(64)  NOT NULL COMMENT '植物昵称',
  species             VARCHAR(128) DEFAULT NULL COMMENT '品种',
  environment         VARCHAR(128) DEFAULT NULL COMMENT '养护环境，如：南阳台',
  cover_image         VARCHAR(512) DEFAULT NULL COMMENT '封面图路径',

  -- 分类：regular=常规植物, propagation=育苗中（扦插）
  plant_type          ENUM('regular', 'propagation') NOT NULL DEFAULT 'regular',

  -- 育苗阶段（仅 plant_type=propagation 时有效）
  propagation_stage   ENUM('water_rooting', 'soil_transplant', 'recovery') DEFAULT NULL
                      COMMENT '水培诱根 / 已定植土培 / 缓苗中',

  -- 母本-子代关系：parent_id 指向母本植物
  parent_id           INT UNSIGNED DEFAULT NULL COMMENT '母本植物 ID（扦插子代）',

  -- 浇水周期配置
  watering_cycle_days INT UNSIGNED NOT NULL DEFAULT 7 COMMENT '基础浇水周期（天）',
  last_watered_at     DATETIME     DEFAULT NULL COMMENT '最后浇水时间',
  next_water_at       DATETIME     DEFAULT NULL COMMENT '下次推荐浇水时间',

  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_user_type (user_id, plant_type),
  INDEX idx_next_water (next_water_at),
  INDEX idx_parent (parent_id),
  CONSTRAINT fk_plants_user   FOREIGN KEY (user_id)   REFERENCES users(id),
  CONSTRAINT fk_plants_parent FOREIGN KEY (parent_id) REFERENCES plants(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='植物档案表';

-- -----------------------------------------------------------
-- 时光轨迹日志表（时间轴打卡记录）
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS plant_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plant_id    INT UNSIGNED NOT NULL COMMENT '关联植物',
  log_type    ENUM('checkin', 'propagation', 'stage_change', 'water', 'system')
              NOT NULL DEFAULT 'checkin' COMMENT '日志类型',
  actions     JSON         DEFAULT NULL COMMENT '打卡动作数组：water/fertilize/prune/repot/pesticide',
  content     TEXT         DEFAULT NULL COMMENT '文字心得',
  photos      JSON         DEFAULT NULL COMMENT '图片路径数组',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_plant_time (plant_id, created_at DESC),
  CONSTRAINT fk_logs_plant FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='植物时光轨迹日志';
