import pool from '../config/database.js';
import { notifyAnomaly } from '../websocket/index.js';

const ANOMALY_CHECK_INTERVAL = parseInt(process.env.ANOMALY_CHECK_INTERVAL_MS) || 90000; // 90 seconds

export function startAnomalyDetection() {
  console.log(`Starting anomaly detection (interval: ${ANOMALY_CHECK_INTERVAL}ms)`);
  
  // Run immediately on startup
  detectAnomalies();
  
  // Then run on interval
  setInterval(detectAnomalies, ANOMALY_CHECK_INTERVAL);
}

async function detectAnomalies() {
  const startTime = Date.now();
  console.log(`\n🔍 Running anomaly detection at ${new Date().toISOString()}`);
  
  try {
    await detectZeroCheckins();
    await detectCapacityBreaches();
    await detectRevenueDrop();
    
    const duration = Date.now() - startTime;
    console.log(`✓ Anomaly detection completed in ${duration}ms\n`);
  } catch (error) {
    console.error('❌ Anomaly detection failed:', error);
  }
}

// Detect zero check-ins for 3+ hours during operating hours
async function detectZeroCheckins() {
  const client = await pool.connect();
  
  try {
    const result = await client.query(`
      WITH gym_last_checkin AS (
        SELECT 
          g.id as gym_id,
          g.name as gym_name,
          g.opens_at,
          g.closes_at,
          MAX(c.checked_in) as last_checkin
        FROM gyms g
        LEFT JOIN checkins c ON g.id = c.gym_id
        WHERE g.status = 'active'
        GROUP BY g.id, g.name, g.opens_at, g.closes_at
      )
      SELECT 
        gym_id,
        gym_name,
        last_checkin,
        EXTRACT(EPOCH FROM (NOW() - last_checkin))/3600 as hours_since_last
      FROM gym_last_checkin
      WHERE 
        -- More than 3 hours since last check-in
        (NOW() - last_checkin) > INTERVAL '3 hours'
        -- And we're currently within operating hours
        AND CURRENT_TIME BETWEEN opens_at AND closes_at
        -- And no active anomaly exists for this gym
        AND NOT EXISTS (
          SELECT 1 FROM anomalies
          WHERE gym_id = gym_last_checkin.gym_id
            AND type = 'zero_checkins'
            AND resolved = FALSE
            AND dismissed = FALSE
        )
    `);
    
    for (const row of result.rows) {
      const anomaly = await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          row.gym_id,
          'zero_checkins',
          'warning',
          `No check-ins detected at ${row.gym_name} for ${Math.floor(row.hours_since_last)} hours during operating hours`
        ]
      );
      
      console.log(`⚠️  Zero check-ins anomaly detected: ${row.gym_name}`);
      notifyAnomaly(anomaly.rows[0]);
    }
  } finally {
    client.release();
  }
}

// Detect capacity breaches (occupancy > 100%)
async function detectCapacityBreaches() {
  const client = await pool.connect();
  
  try {
    const result = await client.query(`
      WITH current_occupancy AS (
        SELECT 
          g.id as gym_id,
          g.name as gym_name,
          g.capacity,
          COUNT(c.id) as current_count,
          ROUND((COUNT(c.id)::decimal / g.capacity) * 100, 2) as occupancy_percent
        FROM gyms g
        LEFT JOIN checkins c ON g.id = c.gym_id AND c.checked_out IS NULL
        WHERE g.status = 'active'
        GROUP BY g.id, g.name, g.capacity
      )
      SELECT *
      FROM current_occupancy
      WHERE 
        occupancy_percent > 100
        AND NOT EXISTS (
          SELECT 1 FROM anomalies
          WHERE gym_id = current_occupancy.gym_id
            AND type = 'capacity_breach'
            AND resolved = FALSE
            AND dismissed = FALSE
        )
    `);
    
    for (const row of result.rows) {
      const anomaly = await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          row.gym_id,
          'capacity_breach',
          'critical',
          `Capacity breach at ${row.gym_name}: ${row.current_count}/${row.capacity} (${row.occupancy_percent}%)`
        ]
      );
      
      console.log(`🚨 Capacity breach detected: ${row.gym_name}`);
      notifyAnomaly(anomaly.rows[0]);
    }
  } finally {
    client.release();
  }
}

// Detect revenue drop (daily revenue below historical average)
async function detectRevenueDrop() {
  const client = await pool.connect();
  
  try {
    const result = await client.query(`
      WITH historical_avg AS (
        SELECT 
          gym_id,
          AVG(daily_revenue) as avg_revenue
        FROM (
          SELECT 
            gym_id,
            paid_at::date,
            SUM(amount) as daily_revenue
          FROM payments
          WHERE paid_at >= CURRENT_DATE - INTERVAL '30 days'
            AND paid_at < CURRENT_DATE
          GROUP BY gym_id, paid_at::date
        ) daily_totals
        GROUP BY gym_id
      ),
      today_revenue AS (
        SELECT 
          gym_id,
          COALESCE(SUM(amount), 0) as today_total
        FROM payments
        WHERE paid_at::date = CURRENT_DATE
        GROUP BY gym_id
      )
      SELECT 
        g.id as gym_id,
        g.name as gym_name,
        COALESCE(tr.today_total, 0) as today_revenue,
        ha.avg_revenue as historical_avg,
        ROUND(((COALESCE(tr.today_total, 0) - ha.avg_revenue) / ha.avg_revenue) * 100, 2) as drop_percentage
      FROM gyms g
      JOIN historical_avg ha ON g.id = ha.gym_id
      LEFT JOIN today_revenue tr ON g.id = tr.gym_id
      WHERE 
        COALESCE(tr.today_total, 0) < (ha.avg_revenue * 0.5)  -- 50% drop
        AND g.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM anomalies
          WHERE gym_id = g.id
            AND type = 'revenue_drop'
            AND detected_at::date = CURRENT_DATE
            AND resolved = FALSE
            AND dismissed = FALSE
        )
    `);
    
    for (const row of result.rows) {
      const anomaly = await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message, revenue_drop)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          row.gym_id,
          'revenue_drop',
          'warning',
          `Revenue drop detected at ${row.gym_name}: $${row.today_revenue} vs avg $${Math.floor(row.historical_avg)}`,
          Math.abs(row.drop_percentage)
        ]
      );
      
      console.log(`📉 Revenue drop detected: ${row.gym_name}`);
      notifyAnomaly(anomaly.rows[0]);
    }
  } finally {
    client.release();
  }
}
