import express from 'express';
import pool from '../config/database.js';
import { notifyCheckin, notifyCheckout, notifyOccupancyUpdate } from '../websocket/index.js';

const router = express.Router();

// GET /api/checkins - Get recent check-ins
router.get('/', async (req, res) => {
  try {
    const { gym_id, limit = 20, active_only = false } = req.query;
    
    let query = `
      SELECT c.*, m.name as member_name, g.name as gym_name
      FROM checkins c
      JOIN members m ON c.member_id = m.id
      JOIN gyms g ON c.gym_id = g.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;
    
    if (gym_id) {
      paramCount++;
      query += ` AND c.gym_id = $${paramCount}`;
      params.push(gym_id);
    }
    
    if (active_only === 'true' || active_only === true) {
      query += ` AND c.checked_out IS NULL`;
    }
    
    query += ` ORDER BY c.checked_in DESC`;
    
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching checkins:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
});

// POST /api/checkins - Create new check-in
router.post('/', async (req, res) => {
  try {
    const { member_id, gym_id } = req.body;
    
    if (!member_id || !gym_id) {
      return res.status(400).json({ error: 'member_id and gym_id are required' });
    }
    
    // Check if member exists and is active
    const memberCheck = await pool.query(
      'SELECT id, status, gym_id FROM members WHERE id = $1',
      [member_id]
    );
    
    if (memberCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    if (memberCheck.rows[0].status !== 'active') {
      return res.status(400).json({ error: 'Member is not active' });
    }
    
    // Check if member already checked in
    const existingCheckin = await pool.query(
      'SELECT id FROM checkins WHERE member_id = $1 AND checked_out IS NULL',
      [member_id]
    );
    
    if (existingCheckin.rows.length > 0) {
      return res.status(400).json({ error: 'Member is already checked in' });
    }
    
    // Create check-in
    const result = await pool.query(
      `INSERT INTO checkins (member_id, gym_id, checked_in)
       VALUES ($1, $2, NOW())
       RETURNING *`,
      [member_id, gym_id]
    );
    
    // Update member's last_checkin_at
    await pool.query(
      'UPDATE members SET last_checkin_at = NOW() WHERE id = $1',
      [member_id]
    );
    
    const checkin = result.rows[0];
    
    // Get current occupancy
    const occupancyResult = await pool.query(
      'SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL',
      [gym_id]
    );
    
    // Broadcast to WebSocket clients
    notifyCheckin(checkin);
    notifyOccupancyUpdate(gym_id, parseInt(occupancyResult.rows[0].count));
    
    res.status(201).json(checkin);
  } catch (error) {
    console.error('Error creating checkin:', error);
    res.status(500).json({ error: 'Failed to create check-in' });
  }
});

// PUT /api/checkins/:id/checkout - Check out
router.put('/:id/checkout', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `UPDATE checkins
       SET checked_out = NOW()
       WHERE id = $1 AND checked_out IS NULL
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Active check-in not found' });
    }
    
    const checkin = result.rows[0];
    
    // Get current occupancy
    const occupancyResult = await pool.query(
      'SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL',
      [checkin.gym_id]
    );
    
    // Broadcast to WebSocket clients
    notifyCheckout(checkin);
    notifyOccupancyUpdate(checkin.gym_id, parseInt(occupancyResult.rows[0].count));
    
    res.json(checkin);
  } catch (error) {
    console.error('Error checking out:', error);
    res.status(500).json({ error: 'Failed to check out' });
  }
});

// GET /api/checkins/occupancy/:gymId - Get current occupancy
router.get('/occupancy/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `SELECT 
        COUNT(*) as current_occupancy,
        g.capacity,
        ROUND((COUNT(*)::decimal / g.capacity) * 100, 2) as occupancy_percentage
       FROM gyms g
       LEFT JOIN checkins c ON g.id = c.gym_id AND c.checked_out IS NULL
       WHERE g.id = $1
       GROUP BY g.id, g.capacity`,
      [gymId]
    );
    
    res.json(result.rows[0] || { current_occupancy: 0, capacity: 0, occupancy_percentage: 0 });
  } catch (error) {
    console.error('Error fetching occupancy:', error);
    res.status(500).json({ error: 'Failed to fetch occupancy' });
  }
});

export default router;
