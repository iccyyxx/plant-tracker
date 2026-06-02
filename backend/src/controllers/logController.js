const pool = require('../config/db');
const { markWatered } = require('../utils/watering');
const { formatLog } = require('../utils/constants');
const { findOwnedPlant } = require('../utils/plantAccess');

/** GET /api/plants/:id/logs */
async function getLogs(req, res) {
  try {
    const plantId = req.params.id;
    const plant = await findOwnedPlant(pool, plantId, req.userId);
    if (!plant) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 20));
    const offset = (page - 1) * pageSize;

    const [countRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM plant_logs WHERE plant_id = ?',
      [plantId]
    );

    const [rows] = await pool.query(
      `SELECT * FROM plant_logs WHERE plant_id = ?
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [plantId, pageSize, offset]
    );

    res.json({
      code: 0,
      data: {
        list: rows.map(formatLog),
        total: countRows[0].total,
        page,
        pageSize,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '获取时间轴失败' });
  }
}

/** POST /api/plants/:id/checkin - 日常打卡 */
async function createCheckin(req, res) {
  const conn = await pool.getConnection();
  try {
    const plantId = req.params.id;
    const { actions = [], content, photos = [] } = req.body;

    if (!actions.length && !content?.trim() && !photos.length) {
      return res.status(400).json({ code: 400, message: '请至少填写一项打卡内容' });
    }

    const plant = await findOwnedPlant(conn, plantId, req.userId);
    if (!plant) {
      return res.status(404).json({ code: 404, message: '植物不存在' });
    }

    const actionList = Array.isArray(actions) ? actions : [];
    const photoList = Array.isArray(photos) ? photos : [];
    const hasWater = actionList.includes('water');

    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO plant_logs (plant_id, log_type, actions, content, photos)
       VALUES (?, 'checkin', ?, ?, ?)`,
      [
        plantId,
        actionList.length ? JSON.stringify(actionList) : null,
        content?.trim() || null,
        photoList.length ? JSON.stringify(photoList) : null,
      ]
    );

    if (hasWater) {
      const schedule = markWatered(plant.watering_cycle_days);
      await conn.query(
        'UPDATE plants SET last_watered_at = ?, next_water_at = ? WHERE id = ?',
        [schedule.lastWateredAt, schedule.nextWaterAt, plantId]
      );
    }

    await conn.commit();

    const [logs] = await pool.query(
      'SELECT * FROM plant_logs WHERE plant_id = ? ORDER BY created_at DESC LIMIT 1',
      [plantId]
    );

    res.status(201).json({ code: 0, data: formatLog(logs[0]) });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ code: 500, message: '打卡失败' });
  } finally {
    conn.release();
  }
}

module.exports = { getLogs, createCheckin };
