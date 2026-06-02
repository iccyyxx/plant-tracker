/** 查询当前用户拥有的植物，不存在或无权限返回 null */
async function findOwnedPlant(db, plantId, userId) {
  const [rows] = await db.query(
    'SELECT * FROM plants WHERE id = ? AND user_id = ?',
    [plantId, userId]
  );
  return rows[0] || null;
}

module.exports = { findOwnedPlant };
