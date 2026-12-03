const express = require('express');
const pool = require('../db');
const { SLOT_MINUTES } = require('../config');
const { wrap, HttpError } = require('../middleware/errors');
const { authenticate, requireRole } = require('../middleware/auth');
const { requireInt, parseSlot } = require('../utils/validate');

const router = express.Router();

// POST /api/reservations  (customer books a table)
router.post(
  '/',
  authenticate,
  requireRole('customer'),
  wrap(async (req, res) => {
    const table_id = requireInt(req.body.table_id, 'Table', 1, 2147483647);
    const guests = requireInt(req.body.no_of_guests, 'Guests', 1, 50);
    const slot = parseSlot(req.body.date, req.body.time);
    const special = req.body.special_request ? String(req.body.special_request).trim().slice(0, 300) : null;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Lock the table row so two people cannot book the same slot at the same moment
      const [tables] = await conn.query(
        `SELECT t.*, r.status AS restaurant_status
         FROM restaurant_tables t JOIN restaurants r ON r.restaurant_id = t.restaurant_id
         WHERE t.table_id = ? FOR UPDATE`,
        [table_id]
      );
      const table = tables[0];
      if (!table) throw new HttpError(404, 'Table not found.');
      if (table.status !== 'active' || table.restaurant_status !== 'active') {
        throw new HttpError(400, 'This table is not available for booking.');
      }
      if (guests > table.capacity) {
        throw new HttpError(400, `This table seats ${table.capacity}. Choose a larger table or fewer guests.`);
      }

      const [[{ is_future }]] = await conn.query('SELECT (? > NOW()) AS is_future', [slot]);
      if (!is_future) throw new HttpError(400, 'Choose a date and time in the future.');

      const [clash] = await conn.query(
        `SELECT reservation_id FROM reservations
         WHERE table_id = ? AND status = 'confirmed'
           AND reservation_time > DATE_SUB(?, INTERVAL ? MINUTE)
           AND reservation_time < DATE_ADD(?, INTERVAL ? MINUTE)`,
        [table_id, slot, SLOT_MINUTES, slot, SLOT_MINUTES]
      );
      if (clash.length) throw new HttpError(409, 'Someone just booked this table for that time. Pick another table or time.');

      const [result] = await conn.query(
        `INSERT INTO reservations (user_id, restaurant_id, table_id, reservation_time, no_of_guests, special_request, status)
         VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
        [req.user.user_id, table.restaurant_id, table_id, slot, guests, special]
      );
      await conn.commit();
      res.status(201).json({
        reservation_id: result.insertId,
        table_id,
        restaurant_id: table.restaurant_id,
        reservation_time: slot,
        no_of_guests: guests,
        status: 'confirmed',
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  })
);

// GET /api/reservations/mine  (customer's own bookings)
router.get(
  '/mine',
  authenticate,
  requireRole('customer'),
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT v.reservation_id, v.reservation_time, v.no_of_guests, v.special_request, v.status,
              r.restaurant_id, r.name AS restaurant_name, r.location, t.table_name
       FROM reservations v
       JOIN restaurants r ON r.restaurant_id = v.restaurant_id
       JOIN restaurant_tables t ON t.table_id = v.table_id
       WHERE v.user_id = ?
       ORDER BY v.reservation_time DESC`,
      [req.user.user_id]
    );
    res.json(rows);
  })
);

// PATCH /api/reservations/:id/status
// Customers can cancel their own booking. Owners can set confirmed / completed / cancelled.
router.patch(
  '/:id/status',
  authenticate,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const status = req.body.status;
    if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
      throw new HttpError(400, 'Status must be confirmed, completed or cancelled.');
    }
    const [rows] = await pool.query(
      `SELECT v.*, r.owner_id FROM reservations v
       JOIN restaurants r ON r.restaurant_id = v.restaurant_id WHERE v.reservation_id = ?`,
      [id]
    );
    const booking = rows[0];
    if (!booking) throw new HttpError(404, 'Reservation not found.');

    const isOwner = req.user.role === 'owner' && booking.owner_id === req.user.user_id;
    const isCustomer = req.user.role === 'customer' && booking.user_id === req.user.user_id;
    if (!isOwner && !isCustomer) throw new HttpError(403, 'You cannot change this reservation.');
    if (isCustomer && status !== 'cancelled') throw new HttpError(403, 'You can only cancel your own reservation.');

    await pool.query('UPDATE reservations SET status = ? WHERE reservation_id = ?', [status, id]);
    res.json({ reservation_id: id, status });
  })
);

module.exports = router;
