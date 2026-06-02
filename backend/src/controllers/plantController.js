const pool = require('../config/db');
const { markWatered, getWaterCountdown } = require('../utils/watering');
const { STAGE_LABELS, STAGE_ORDER } = require('../utils/constants');
const { findOwnedPlant } = require('../utils/plantAccess');

function formatPlant(row) {
  const countdown = getWaterCountdown(row.next_water_at);
  return {
    id: row.id,
    nickname: row.nickname,
    species: row.species,
    environment: row.environment,
    coverImage: row.cover_image,
    plantType: row.plant_type,
    propagationStage: row.propagation_stage,
    parentId: row.parent_id,
    wateringCycleDays: row.watering_cycle_days,
    lastWateredAt: row.last_watered_at,
    nextWaterAt: row.next_water_at,
    waterCountdown: countdown.text,
    waterOverdue: countdown.overdue,
    daysLeft: countdown.daysLeft,
    createdAt: row.created_at,
  };
}

/** GET /api/plants - 首页植物列表 */
async function listPlants(req, res) {
  try {
    const { type } = req.query;
    let sql = 'SELECT * FROM plants WHERE user_id = ?';
    const params = [req.userId];

    if (type === 'regular' || type === 'propagation') {
      sql += ' AND plant_type = ?';
      params.push(type);
    }

    sql += ' ORDER BY next_water_at IS NULL, next_water_at ASC, created_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json({ code: 0, data: rows.map(formatPlant) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取植物列表失败' });
  }
}

/** GET /api/plants/watering-due - 今日待浇水提醒 */
async function wateringDue(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM plants
       WHERE user_id = ? AND plant_type = 'regular'
         AND next_water_at IS NOT NULL
         AND DATE(next_water_at) <= CURDATE()
       ORDER BY next_water_at ASC`,
      [req.userId]
    );
    res.json({ code: 0, data: rows.map(formatPlant) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取待浇水列表失败' });
  }
}

/** GET /api/plants/:id */
async function getPlant(req, res) {
  try {
    const plantId = req.params.id;
    const row = await findOwnedPlant(pool, plantId, req.userId);
    if (!row) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }

    const plant = formatPlant(row);
    let parent = null;

    if (row.parent_id) {
      const parentRow = await findOwnedPlant(pool, row.parent_id, req.userId);
      if (parentRow) {
        parent = {
          id: parentRow.id,
          nickname: parentRow.nickname,
          species: parentRow.species,
          coverImage: parentRow.cover_image,
        };
      }
    }

    const [children] = await pool.query(
      'SELECT * FROM plants WHERE parent_id = ? AND user_id = ? ORDER BY created_at DESC',
      [plantId, req.userId]
    );

    res.json({
      code: 0,
      data: {
        ...plant,
        propagationStageLabel: plant.propagationStage
          ? STAGE_LABELS[plant.propagationStage]
          : null,
        parent,
        children: children.map(formatPlant),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取植物详情失败' });
  }
}

/** GET /api/plants/:id/children */
async function getChildren(req, res) {
  try {
    const parent = await findOwnedPlant(pool, req.params.id, req.userId);
    if (!parent) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM plants WHERE parent_id = ? AND user_id = ? ORDER BY created_at DESC',
      [req.params.id, req.userId]
    );
    res.json({ code: 0, data: rows.map(formatPlant) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取子代列表失败' });
  }
}

/** POST /api/plants - 添加植物档案 */
async function createPlant(req, res) {
  const conn = await pool.getConnection();
  try {
    const {
      nickname,
      species,
      environment,
      coverImage,
      plantType = 'regular',
      propagationStage,
      parentId,
      wateringCycleDays = 7,
      lastWateredAt,
    } = req.body;

    if (!nickname?.trim()) {
      return res.status(400).json({ code: 400, message: '请填写植物昵称' });
    }

    let lastWatered = lastWateredAt ? new Date(lastWateredAt) : null;
    let nextWater = null;
    if (lastWatered) {
      const schedule = markWatered(Number(wateringCycleDays));
      lastWatered = schedule.lastWateredAt;
      nextWater = schedule.nextWaterAt;
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO plants
        (user_id, nickname, species, environment, cover_image,
         plant_type, propagation_stage, parent_id,
         watering_cycle_days, last_watered_at, next_water_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.userId,
        nickname.trim(),
        species || null,
        environment || null,
        coverImage || null,
        plantType,
        plantType === 'propagation' ? (propagationStage || 'water_rooting') : null,
        parentId || null,
        Number(wateringCycleDays) || 7,
        lastWatered,
        nextWater,
      ]
    );

    const plantId = result.insertId;

    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, content)
       VALUES (?, 'system', ?)`,
      [plantId, `创建了植物档案「${nickname.trim()}」`]
    );

    await conn.commit();

    const [rows] = await pool.query('SELECT * FROM plants WHERE id = ?', [plantId]);
    res.status(201).json({ code: 0, data: formatPlant(rows[0]) });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ code: 500, message: '添加植物失败' });
  } finally {
    conn.release();
  }
}

/** POST /api/plants/:id/water - 快捷浇水 */
async function waterPlant(req, res) {
  const conn = await pool.getConnection();
  try {
    const plantId = req.params.id;
    const plant = await findOwnedPlant(conn, plantId, req.userId);
    if (!plant) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }

    const schedule = markWatered(plant.watering_cycle_days);

    await conn.beginTransaction();

    await conn.query(
      'UPDATE plants SET last_watered_at = ?, next_water_at = ? WHERE id = ?',
      [schedule.lastWateredAt, schedule.nextWaterAt, plantId]
    );

    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, actions, content)
       VALUES (?, 'water', ?, '快捷浇水打卡')`,
      [plantId, JSON.stringify(['water'])]
    );

    await conn.commit();

    const [updated] = await pool.query('SELECT * FROM plants WHERE id = ?', [plantId]);
    res.json({ code: 0, data: formatPlant(updated[0]) });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ code: 500, message: '浇水记录失败' });
  } finally {
    conn.release();
  }
}

/** POST /api/plants/:id/propagate - 修剪并扦插 */
async function propagate(req, res) {
  const conn = await pool.getConnection();
  try {
    const parentId = req.params.id;
    const parent = await findOwnedPlant(conn, parentId, req.userId);
    if (!parent) {
      return res.status(404).json({ code: 404, message: '母本植物不存在' });
    }

    if (parent.plant_type !== 'regular') {
      return res.status(400).json({ code: 400, message: '仅常规植物可作为母本进行扦插' });
    }

    const [countRows] = await conn.query(
      'SELECT COUNT(*) AS cnt FROM plants WHERE parent_id = ?',
      [parentId]
    );
    const childIndex = countRows[0].cnt + 1;
    const childNickname = `${parent.nickname} 的扦插苗${childIndex}号`;
    const now = new Date();
    const logContent = `${formatDateTime(now)} 从「${parent.nickname}」身上修剪并开始扦插`;

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO plants
        (user_id, nickname, species, environment, cover_image,
         plant_type, propagation_stage, parent_id, watering_cycle_days)
       VALUES (?, ?, ?, ?, ?, 'propagation', 'water_rooting', ?, ?)`,
      [
        req.userId,
        childNickname,
        parent.species,
        parent.environment,
        parent.cover_image,
        parentId,
        parent.watering_cycle_days,
      ]
    );

    const childId = result.insertId;

    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, content) VALUES (?, 'propagation', ?)`,
      [parentId, logContent]
    );
    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, content) VALUES (?, 'propagation', ?)`,
      [childId, logContent]
    );

    await conn.commit();

    const [childRows] = await pool.query('SELECT * FROM plants WHERE id = ?', [childId]);
    res.status(201).json({ code: 0, data: formatPlant(childRows[0]) });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ code: 500, message: '扦插创建失败' });
  } finally {
    conn.release();
  }
}

/** PUT /api/plants/:id/stage - 育苗阶段推进或毕业 */
async function advanceStage(req, res) {
  const conn = await pool.getConnection();
  try {
    const plantId = req.params.id;
    const plant = await findOwnedPlant(conn, plantId, req.userId);
    if (!plant) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }

    if (plant.plant_type !== 'propagation') {
      return res.status(400).json({ code: 400, message: '该植物不在育苗阶段' });
    }

    const currentIdx = STAGE_ORDER.indexOf(plant.propagation_stage);
    const isGraduate = req.body.graduate === true;

    let newStage = null;
    let newType = 'propagation';
    let logContent = '';

    if (isGraduate) {
      if (plant.propagation_stage !== 'recovery') {
        return res.status(400).json({ code: 400, message: '缓苗期结束后才能毕业转为常规植物' });
      }
      newType = 'regular';
      logContent = `🎓 毕业啦！「${plant.nickname}」转为常规植物`;
    } else {
      if (currentIdx < 0 || currentIdx >= STAGE_ORDER.length - 1) {
        return res.status(400).json({ code: 400, message: '已是最后阶段，请选择毕业' });
      }
      newStage = STAGE_ORDER[currentIdx + 1];
      logContent = `阶段推进：${STAGE_LABELS[plant.propagation_stage]} → ${STAGE_LABELS[newStage]}`;
    }

    await conn.beginTransaction();

    await conn.query(
      'UPDATE plants SET plant_type = ?, propagation_stage = ? WHERE id = ?',
      [newType, newStage, plantId]
    );

    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, content) VALUES (?, 'stage_change', ?)`,
      [plantId, logContent]
    );

    await conn.commit();

    const [updated] = await pool.query('SELECT * FROM plants WHERE id = ?', [plantId]);
    const formatted = formatPlant(updated[0]);
    res.json({
      code: 0,
      data: {
        ...formatted,
        propagationStageLabel: formatted.propagationStage
          ? STAGE_LABELS[formatted.propagationStage]
          : null,
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ code: 500, message: '阶段更新失败' });
  } finally {
    conn.release();
  }
}

function formatDateTime(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

module.exports = {
  listPlants,
  wateringDue,
  getPlant,
  getChildren,
  createPlant,
  waterPlant,
  propagate,
  advanceStage,
};
