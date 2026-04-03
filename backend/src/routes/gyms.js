import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// GET /api/gyms - Get all gyms
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        g.*,
        (SELECT COUNT(*) FROM members WHERE gym_id = g.id AND status = 'active') as active_members,
        (SELECT COUNT(*) FROM checkins WHERE gym_id = g.id AND checked_out IS NULL) as current_occupancy
       FROM gyms g
       ORDER BY g.name`
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching gyms:', error);
    res.status(500).json({ error: 'Failed to fetch gyms' });
  }
});

// GET /api/gyms/:id - Get gym by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT 
        g.*,
        (SELECT COUNT(*) FROM members WHERE gym_id = g.id AND status = 'active') as active_members,
        (SELECT COUNT(*) FROM checkins WHERE gym_id = g.id AND checked_out IS NULL) as current_occupancy,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE gym_id = g.id AND paid_at::date = CURRENT_DATE) as today_revenue,
        (SELECT COUNT(*) FROM checkins WHERE gym_id = g.id AND checked_in::date = CURRENT_DATE) as today_checkins
       FROM gyms g
       WHERE g.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Gym not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching gym:', error);
    res.status(500).json({ error: 'Failed to fetch gym' });
  }
});

// GET /api/gyms/:id/stats - Get gym statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Current occupancy
    const occupancyResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM checkins
       WHERE gym_id = $1 AND checked_out IS NULL`,
      [id]
    );
    
    // Today's check-ins
    const todayCheckinsResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM checkins
       WHERE gym_id = $1 AND checked_in::date = CURRENT_DATE`,
      [id]
    );
    
    // Today's revenue
    const todayRevenueResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM payments
       WHERE gym_id = $1 AND paid_at::date = CURRENT_DATE`,
      [id]
    );
    
    // Last 7 days revenue
    const weekRevenueResult = await pool.query(
      `SELECT 
        paid_at::date as date,
        SUM(amount) as revenue
       FROM payments
       WHERE gym_id = $1 AND paid_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY paid_at::date
       ORDER BY date`,
      [id]
    );
    
    res.json({
      currentOccupancy: parseInt(occupancyResult.rows[0].count),
      todayCheckins: parseInt(todayCheckinsResult.rows[0].count),
      todayRevenue: parseFloat(todayRevenueResult.rows[0].total),
      last7DaysRevenue: weekRevenueResult.rows
    });
  } catch (error) {
    console.error('Error fetching gym stats:', error);
    res.status(500).json({ error: 'Failed to fetch gym statistics' });
  }
});

export default router;
