const express = require('express');
const pool = require('../db');
const { SLOT_MINUTES } = require('../config');
const { wrap, HttpError } = require('../middleware/errors');
const { authenticate, requireRole } = require('../middleware/auth');
const { requireText, requireInt, parseSlot } = require('../utils/validate');

const router = express.Router();

// Loads a restaurant and makes sure the logged-in owner owns it
async function loadOwned(req) {
  const id = Number(req.params.id);
  const [rows] = await pool.query('SELECT * FROM restaurants WHERE restaurant_id = ?', [id]);
  if (!rows.length) throw new HttpError(404, 'Restaurant not found.');
  if (rows[0].owner_id !== req.user.user_id) throw new HttpError(403, 'You can only manage your own restaurants.');
  return rows[0];
}

const restaurantFields = (body) => ({
  name: requireText(body.name, 'Restaurant name', 120),
  location: requireText(body.location, 'Location', 200),
  cuisine: requireText(body.cuisine, 'Cuisine', 60),
  description: body.description ? String(body.description).trim().slice(0, 1000) : null,
});

/* ---------- Public: browse ---------- */

// GET /api/restaurants?search=&cuisine=
router.get(
  '/',
  wrap(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const cuisine = String(req.query.cuisine || '').trim();
    const where = ["r.status = 'active'"];
    const params = [];
    if (search) {
      where.push('(r.name LIKE ? OR r.location LIKE ? OR r.cuisine LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (cuisine) {
      where.push('r.cuisine = ?');
      params.push(cuisine);
    }
    const [rows] = await pool.query(
      `SELECT r.restaurant_id, r.name, r.location, r.cuisine, r.description,
              COUNT(t.table_id) AS table_count, COALESCE(MAX(t.capacity), 0) AS max_capacity
       FROM restaurants r
       LEFT JOIN restaurant_tables t ON t.restaurant_id = r.restaurant_id AND t.status = 'active'
       WHERE ${where.join(' AND ')}
       GROUP BY r.restaurant_id
       ORDER BY r.name`,
      params
    );
    res.json(rows);
  })
);

// GET /api/restaurants/cuisines
router.get(
  '/cuisines',
  wrap(async (req, res) => {
    const [rows] = await pool.query("SELECT DISTINCT cuisine FROM restaurants WHERE status = 'active' ORDER BY cuisine");
    res.json(rows.map((r) => r.cuisine));
  })
);

// GET /api/restaurants/mine  (owner)
router.get(
  '/mine',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT r.*, (SELECT COUNT(*) FROM restaurant_tables t WHERE t.restaurant_id = r.restaurant_id) AS table_count,
              (SELECT COUNT(*) FROM reservations v WHERE v.restaurant_id = r.restaurant_id
                 AND v.status = 'confirmed' AND v.reservation_time >= NOW()) AS upcoming
       FROM restaurants r WHERE r.owner_id = ? ORDER BY r.created_at DESC`,
      [req.user.user_id]
    );
    res.json(rows);
  })
);

// GET /api/restaurants/:id  (details, tables, menu)
router.get(
  '/:id',
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM restaurants WHERE restaurant_id = ?', [id]);
    if (!rows.length) throw new HttpError(404, 'Restaurant not found.');
    const [tables] = await pool.query(
      'SELECT table_id, table_name, capacity, status FROM restaurant_tables WHERE restaurant_id = ? ORDER BY capacity, table_name',
      [id]
    );
    const [menu] = await pool.query(
      'SELECT item_id, name, description, price, category FROM menu_items WHERE restaurant_id = ? ORDER BY category, name',
      [id]
    );
    res.json({ ...rows[0], tables, menu });
  })
);

// GET /api/restaurants/:id/availability?date=YYYY-MM-DD&time=HH:MM&guests=2
router.get(
  '/:id/availability',
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const slot = parseSlot(req.query.date, req.query.time);
    const guests = requireInt(req.query.guests, 'Guests', 1, 50);
    const [tables] = await pool.query(
      `SELECT t.table_id, t.table_name, t.capacity
       FROM restaurant_tables t
       WHERE t.restaurant_id = ? AND t.status = 'active' AND t.capacity >= ?
         AND NOT EXISTS (
           SELECT 1 FROM reservations v
           WHERE v.table_id = t.table_id AND v.status = 'confirmed'
             AND v.reservation_time > DATE_SUB(?, INTERVAL ? MINUTE)
             AND v.reservation_time < DATE_ADD(?, INTERVAL ? MINUTE))
       ORDER BY t.capacity, t.table_name`,
      [id, guests, slot, SLOT_MINUTES, slot, SLOT_MINUTES]
    );
    res.json(tables);
  })
);

/* ---------- Owner: manage restaurant ---------- */

// POST /api/restaurants
router.post(
  '/',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const f = restaurantFields(req.body);
    const [result] = await pool.query(
      'INSERT INTO restaurants (owner_id, name, location, cuisine, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.user_id, f.name, f.location, f.cuisine, f.description]
    );
    res.status(201).json({ restaurant_id: result.insertId, ...f, status: 'active' });
  })
);

// PUT /api/restaurants/:id
router.put(
  '/:id',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const f = restaurantFields(req.body);
    const status = req.body.status === 'inactive' ? 'inactive' : 'active';
    await pool.query(
      'UPDATE restaurants SET name = ?, location = ?, cuisine = ?, description = ?, status = ? WHERE restaurant_id = ?',
      [f.name, f.location, f.cuisine, f.description, status, r.restaurant_id]
    );
    res.json({ restaurant_id: r.restaurant_id, ...f, status });
  })
);

// DELETE /api/restaurants/:id
router.delete(
  '/:id',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    await pool.query('DELETE FROM restaurants WHERE restaurant_id = ?', [r.restaurant_id]);
    res.json({ message: 'Restaurant deleted.' });
  })
);

/* ---------- Owner: tables ---------- */

const tableFields = (body) => ({
  table_name: requireText(body.table_name, 'Table name', 50),
  capacity: requireInt(body.capacity, 'Capacity', 1, 50),
  status: body.status === 'inactive' ? 'inactive' : 'active',
});

// POST /api/restaurants/:id/tables
router.post(
  '/:id/tables',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const f = tableFields(req.body);
    const [result] = await pool.query(
      'INSERT INTO restaurant_tables (restaurant_id, table_name, capacity, status) VALUES (?, ?, ?, ?)',
      [r.restaurant_id, f.table_name, f.capacity, f.status]
    );
    res.status(201).json({ table_id: result.insertId, ...f });
  })
);

// PUT /api/restaurants/:id/tables/:tableId
router.put(
  '/:id/tables/:tableId',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const f = tableFields(req.body);
    const [result] = await pool.query(
      'UPDATE restaurant_tables SET table_name = ?, capacity = ?, status = ? WHERE table_id = ? AND restaurant_id = ?',
      [f.table_name, f.capacity, f.status, Number(req.params.tableId), r.restaurant_id]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Table not found.');
    res.json({ table_id: Number(req.params.tableId), ...f });
  })
);

// DELETE /api/restaurants/:id/tables/:tableId
router.delete(
  '/:id/tables/:tableId',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    try {
      const [result] = await pool.query('DELETE FROM restaurant_tables WHERE table_id = ? AND restaurant_id = ?', [
        Number(req.params.tableId),
        r.restaurant_id,
      ]);
      if (!result.affectedRows) throw new HttpError(404, 'Table not found.');
    } catch (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        throw new HttpError(409, 'This table has reservations. Mark it inactive instead of deleting it.');
      }
      throw err;
    }
    res.json({ message: 'Table deleted.' });
  })
);

/* ---------- Owner: menu ---------- */

// POST /api/restaurants/:id/menu
router.post(
  '/:id/menu',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const name = requireText(req.body.name, 'Dish name', 120);
    const category = requireText(req.body.category || 'Mains', 'Category', 50);
    const description = req.body.description ? String(req.body.description).trim().slice(0, 300) : null;
    const price = Number(req.body.price);
    if (!Number.isFinite(price) || price < 0 || price > 100000) throw new HttpError(400, 'Enter a valid price.');
    const [result] = await pool.query(
      'INSERT INTO menu_items (restaurant_id, name, description, price, category) VALUES (?, ?, ?, ?, ?)',
      [r.restaurant_id, name, description, price, category]
    );
    res.status(201).json({ item_id: result.insertId, name, description, price, category });
  })
);

// DELETE /api/restaurants/:id/menu/:itemId
router.delete(
  '/:id/menu/:itemId',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const [result] = await pool.query('DELETE FROM menu_items WHERE item_id = ? AND restaurant_id = ?', [
      Number(req.params.itemId),
      r.restaurant_id,
    ]);
    if (!result.affectedRows) throw new HttpError(404, 'Menu item not found.');
    res.json({ message: 'Menu item deleted.' });
  })
);

/* ---------- Owner: reservations for this restaurant ---------- */

// GET /api/restaurants/:id/reservations
router.get(
  '/:id/reservations',
  authenticate,
  requireRole('owner'),
  wrap(async (req, res) => {
    const r = await loadOwned(req);
    const [rows] = await pool.query(
      `SELECT v.reservation_id, v.reservation_time, v.no_of_guests, v.special_request, v.status,
              u.name AS customer_name, u.phone AS customer_phone, t.table_name
       FROM reservations v
       JOIN users u ON u.user_id = v.user_id
       JOIN restaurant_tables t ON t.table_id = v.table_id
       WHERE v.restaurant_id = ?
       ORDER BY v.reservation_time DESC`,
      [r.restaurant_id]
    );
    res.json(rows);
  })
);

module.exports = router;
