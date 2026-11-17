import { Router } from 'express';
import { body, param, query as queryValidator, validationResult } from 'express-validator';
import pool from '../config/db.js';
import { calculateFee } from '../utils/parking.js';

const router = Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
  next();
};

router.get('/', [
  queryValidator('status').optional().isIn(['active','completed','all']),
  queryValidator('search').optional().isString().trim().isLength({ max: 100 })
], validate, async (req, res, next) => {
  try {
    const status = req.query.status || 'all';
    const search = (req.query.search || '').trim();
    let sql = `SELECT r.*, s.slot_number, s.slot_type FROM parking_records r
               JOIN parking_slots s ON s.id = r.slot_id`;
    const conditions = [];
    const params = [];
    if (status !== 'all') { conditions.push('r.status = ?'); params.push(status); }
    if (search) {
      conditions.push('(r.vehicle_number LIKE ? OR r.driver_name LIKE ? OR s.slot_number LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY r.check_in DESC LIMIT 500';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/check-in', [
  body('vehicle_number').trim().isLength({ min: 3, max: 20 }).matches(/^[A-Za-z0-9 -]+$/),
  body('vehicle_type').isIn(['car','bike','van','other']),
  body('driver_name').trim().isLength({ min: 2, max: 100 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('slot_id').optional().isInt({ min: 1 })
], validate, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const vehicleNumber = req.body.vehicle_number.trim().toUpperCase();

    const [activeVehicle] = await connection.execute(
      "SELECT id FROM parking_records WHERE vehicle_number = ? AND status = 'active' FOR UPDATE",
      [vehicleNumber]
    );
    if (activeVehicle.length) {
      await connection.rollback();
      return res.status(409).json({ message: 'This vehicle already has an active parking record.' });
    }

    let slotRows;
    if (req.body.slot_id) {
      [slotRows] = await connection.execute(
        "SELECT * FROM parking_slots WHERE id = ? AND status = 'available' FOR UPDATE",
        [req.body.slot_id]
      );
    } else {
      [slotRows] = await connection.execute(
        "SELECT * FROM parking_slots WHERE status = 'available' ORDER BY slot_number LIMIT 1 FOR UPDATE"
      );
    }
    if (!slotRows.length) {
      await connection.rollback();
      return res.status(409).json({ message: 'No available parking slot. Choose another slot or check back later.' });
    }

    const slot = slotRows[0];
    const [result] = await connection.execute(
      `INSERT INTO parking_records (vehicle_number, vehicle_type, driver_name, phone, slot_id)
       VALUES (?, ?, ?, ?, ?)`,
      [vehicleNumber, req.body.vehicle_type, req.body.driver_name.trim(), req.body.phone || null, slot.id]
    );
    await connection.execute("UPDATE parking_slots SET status = 'occupied' WHERE id = ?", [slot.id]);
    await connection.commit();

    const [recordRows] = await pool.execute(
      `SELECT r.*, s.slot_number, s.slot_type FROM parking_records r
       JOIN parking_slots s ON s.id = r.slot_id WHERE r.id = ?`,
      [result.insertId]
    );
    res.status(201).json(recordRows[0]);
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally { connection.release(); }
});

router.post('/:id/check-out', [
  param('id').isInt({ min: 1 })
], validate, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT r.*, s.id AS actual_slot_id FROM parking_records r
       JOIN parking_slots s ON s.id = r.slot_id
       WHERE r.id = ? AND r.status = 'active' FOR UPDATE`,
      [req.params.id]
    );
    if (!rows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Active parking record not found.' });
    }
    const record = rows[0];
    const checkOut = new Date();
    const fee = calculateFee(record.check_in, checkOut);
    await connection.execute(
      "UPDATE parking_records SET check_out = ?, fee = ?, status = 'completed' WHERE id = ?",
      [checkOut, fee, record.id]
    );
    await connection.execute(
      "UPDATE parking_slots SET status = 'available' WHERE id = ?",
      [record.actual_slot_id]
    );
    await connection.commit();
    res.json({ message: 'Vehicle checked out successfully.', record_id: record.id, vehicle_number: record.vehicle_number, check_out: checkOut, fee });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally { connection.release(); }
});
// Payment API
router.post('/:id/payment', [
  param('id').isInt({ min: 1 })
], validate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, vehicle_number, fee, status, payment_status
       FROM parking_records
       WHERE id = ?`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        message: 'Parking record not found.'
      });
    }

    const record = rows[0];

    if (record.status !== 'completed') {
      return res.status(400).json({
        message: 'Vehicle must be checked out before payment.'
      });
    }

    if (record.payment_status === 'paid') {
      return res.status(409).json({
        message: 'Payment already completed.'
      });
    }

    await pool.execute(
      `UPDATE parking_records
       SET payment_status = 'paid'
       WHERE id = ?`,
      [record.id]
    );

    res.json({
      message: 'Payment successful.',
      vehicle_number: record.vehicle_number,
      amount: record.fee,
      payment_status: 'paid'
    });

  } catch (err) {
    next(err);
  }
});





export default router;
