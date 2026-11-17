import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const [[slotCounts]] = await pool.query(`
      SELECT COUNT(*) AS total,
        SUM(status = 'available') AS available,
        SUM(status = 'occupied') AS occupied,
        SUM(status = 'maintenance') AS maintenance
      FROM parking_slots
    `);
    const [[active]] = await pool.query(
      `SELECT COUNT(*) AS active, COALESCE(SUM(fee), 0) AS revenue
       FROM parking_records WHERE status = 'active'`
    );
    const [[completed]] = await pool.query(
      `SELECT COUNT(*) AS completed, COALESCE(SUM(fee), 0) AS totalRevenue
       FROM parking_records WHERE status = 'completed'`
    );
    res.json({ ...slotCounts, active: active.active, currentRevenue: active.revenue, completed: completed.completed, totalRevenue: completed.totalRevenue });
  } catch (err) { next(err); }
});

export default router;
