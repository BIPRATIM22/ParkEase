import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import pool from '../config/db.js';

const router = Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
  next();
};

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM parking_slots ORDER BY slot_number');
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', [
  body('slot_number').trim().isLength({ min: 2, max: 12 }),
  body('slot_type').optional().isIn(['regular','accessible','electric']),
  body('status').optional().isIn(['available','maintenance'])
], validate, async (req, res, next) => {
  try {
    const { slot_number, slot_type = 'regular', status = 'available' } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO parking_slots (slot_number, slot_type, status) VALUES (?, ?, ?)',
      [slot_number, slot_type, status]
    );
    const [rows] = await pool.execute('SELECT * FROM parking_slots WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That slot number already exists.' });
    next(err);
  }
});

router.patch('/:id/status', [
  param('id').isInt({ min: 1 }),
  body('status').isIn(['available','maintenance'])
], validate, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM parking_slots WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!rows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Slot not found.' });
    }
    if (rows[0].status === 'occupied') {
      await connection.rollback();
      return res.status(409).json({ message: 'An occupied slot cannot be changed.' });
    }
    await connection.execute('UPDATE parking_slots SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    await connection.commit();
    res.json({ ...rows[0], status: req.body.status });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally { connection.release(); }
});

export default router;
