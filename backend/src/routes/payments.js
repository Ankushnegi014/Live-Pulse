import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// GET /api/payments - Get payments with optional filters
router.get('/', async (req, res) => {
  try {
    const { gym_id, member_id, limit = 50, offset = 0 } = req.query;
    
    let query = `
      SELECT p.*, m.name as member_name, g.name as gym_name
      FROM payments p
      JOIN members m ON p.member_id = m.id
      JOIN gyms g ON p.gym_id = g.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;
    
    if (gym_id) {
      paramCount++;
      query += ` AND p.gym_id = $${paramCount}`;
      params.push(gym_id);
    }
    
    if (member_id) {
      paramCount++;
      query += ` AND p.member_id = $${paramCount}`;
      params.push(member_id);
    }
    
    query += ' ORDER BY p.paid_at DESC';
    
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// GET /api/payments/:id - Get payment by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT p.*, m.name as member_name, g.name as gym_name
       FROM payments p
       JOIN members m ON p.member_id = m.id
       JOIN gyms g ON p.gym_id = g.id
       WHERE p.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({ error: 'Failed to fetch payment' });
  }
});

export default router;
