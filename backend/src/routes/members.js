import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// GET /api/members - Get all members with optional filters
router.get('/', async (req, res) => {
  try {
    const { gym_id, status, plan_type, limit = 100, offset = 0 } = req.query;
    
    let query = 'SELECT * FROM members WHERE 1=1';
    const params = [];
    let paramCount = 0;
    
    if (gym_id) {
      paramCount++;
      query += ` AND gym_id = $${paramCount}`;
      params.push(gym_id);
    }
    
    if (status) {
      paramCount++;
      query += ` AND status = $${paramCount}`;
      params.push(status);
    }
    
    if (plan_type) {
      paramCount++;
      query += ` AND plan_type = $${paramCount}`;
      params.push(plan_type);
    }
    
    query += ' ORDER BY created_at DESC';
    
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

// GET /api/members/:id - Get member by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT m.*, g.name as gym_name
       FROM members m
       JOIN gyms g ON m.gym_id = g.id
       WHERE m.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching member:', error);
    res.status(500).json({ error: 'Failed to fetch member' });
  }
});

// GET /api/members/:id/checkins - Get member's check-in history
router.get('/:id/checkins', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 20 } = req.query;
    
    const result = await pool.query(
      `SELECT c.*, g.name as gym_name
       FROM checkins c
       JOIN gyms g ON c.gym_id = g.id
       WHERE c.member_id = $1
       ORDER BY c.checked_in DESC
       LIMIT $2`,
      [id, limit]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching member checkins:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
});

export default router;
