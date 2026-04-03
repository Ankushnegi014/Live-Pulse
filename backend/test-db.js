import pool from './src/config/database.js';

async function testDB() {
  try {
    console.log('Testing database connection...');
    
    // Test connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Connection successful:', result.rows[0]);
    
    // Check gyms
    const gyms = await pool.query('SELECT COUNT(*) FROM gyms');
    console.log(`Gyms in database: ${gyms.rows[0].count}`);
    
    // Check members
    const members = await pool.query('SELECT COUNT(*) FROM members');
    console.log(`Members in database: ${members.rows[0].count}`);
    
    // Check checkins
    const checkins = await pool.query('SELECT COUNT(*) FROM checkins');
    console.log(`Check-ins in database: ${checkins.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
  } finally {
    await pool.end();
  }
}

testDB();
