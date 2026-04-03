import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// GET /api/anomalies - Get all anomalies with optional filters
router.get('/', async (req, res) => {
  try {
    const { gym_id, active_only = 'true', severity } = req.query;
    
    let query = `
      SELECT a.*, g.name as gym_name
      FROM anomalies a
      JOIN gyms g ON a.gym_id = g.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;
    
    if (gym_id) {
      paramCount++;
      query += ` AND a.gym_id = $${paramCount}`;
      params.push(gym_id);
    }
    
    if (active_only === 'true') {
      query += ` AND a.resolved = FALSE AND a.dismissed = FALSE`;
    }
    
    if (severity) {
      paramCount++;
      query += ` AND a.severity = $${paramCount}`;
      params.push(severity);
    }
    
    query += ' ORDER BY a.detected_at DESC';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching anomalies:', error);
    res.status(500).json({ error: 'Failed to fetch anomalies' });
  }
});

// GET /api/anomalies/:id - Get anomaly by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT a.*, g.name as gym_name
       FROM anomalies a
       JOIN gyms g ON a.gym_id = g.id
       WHERE a.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Anomaly not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching anomaly:', error);
    res.status(500).json({ error: 'Failed to fetch anomaly' });
  }
});

// PUT /api/anomalies/:id/dismiss - Dismiss an anomaly
router.put('/:id/dismiss', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `UPDATE anomalies
       SET dismissed = TRUE
       WHERE id = $1 AND resolved = FALSE
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Anomaly not found or already resolved' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error dismissing anomaly:', error);
    res.status(500).json({ error: 'Failed to dismiss anomaly' });
  }
});

// PUT /api/anomalies/:id/resolve - Resolve an anomaly
router.put('/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `UPDATE anomalies
       SET resolved = TRUE, resolved_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Anomaly not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error resolving anomaly:', error);
    res.status(500).json({ error: 'Failed to resolve anomaly' });
  }
});

export default router;
