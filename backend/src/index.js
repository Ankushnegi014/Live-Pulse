import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import http from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root
dotenv.config({ path: join(__dirname, '../../.env') });

// Routes
import gymsRouter from './routes/gyms.js';
import membersRouter from './routes/members.js';
import checkinsRouter from './routes/checkins.js';
import paymentsRouter from './routes/payments.js';
import analyticsRouter from './routes/analytics.js';
import anomaliesRouter from './routes/anomalies.js';

// WebSocket handler
import { initWebSocket } from './websocket/index.js';

// Jobs
import { startAnomalyDetection } from './jobs/anomaly-detector.js';

const app = express();
const PORT = process.env.PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/gyms', gymsRouter);
app.use('/api/members', membersRouter);
app.use('/api/checkins', checkinsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/anomalies', anomaliesRouter);

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start HTTP server
app.listen(PORT, () => {
  console.log(`\n🚀 LivePulse Backend Server`);
  console.log(`   HTTP API: http://localhost:${PORT}`);
  console.log(`   WebSocket: ws://localhost:${WS_PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV}`);
  console.log(`\n✅ Server is running!\n`);
});

// Start WebSocket server
const wsServer = new WebSocketServer({ port: WS_PORT });
initWebSocket(wsServer);

console.log(`🔌 WebSocket server started on port ${WS_PORT}`);

// Start anomaly detection job
startAnomalyDetection();
console.log(`🔍 Anomaly detection job started\n`);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
