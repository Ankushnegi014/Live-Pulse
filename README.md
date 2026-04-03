# LivePulse - Real-Time Gym Analytics Platform

A comprehensive gym management and analytics platform with real-time monitoring, anomaly detection, and data visualization.

## Features

### Module 1 - Live Gym Operations Dashboard
- Real-time occupancy counter with WebSocket updates
- 7-day × 24-hour occupancy heatmap
- Revenue tracking and trends
- Live activity feed (check-ins/check-outs)
- Anomaly alerts (dismissable/resolvable)

### Module 2 - Analytics Engine
- 7-day revenue heatmap
- Membership distribution charts
- Peak hours analysis
- Revenue volatility comparison
- Churn risk reporting

### Module 3 - Anomaly Detection Engine
- Automatic detection every 90 seconds
- Zero check-ins detection
- Capacity breach alerts
- Revenue drop warnings

### Module 4 - Data Simulation Engine
- Realistic test data generation
- Smart peak hours simulation
- Configurable check-in patterns

## Tech Stack

- **Database**: PostgreSQL 15
- **Backend**: Node.js 20 + Express 4 + WebSocket
- **Frontend**: React 18 + Vite + Chart.js
- **Infrastructure**: Docker Compose

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local development)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd LivePulse
```

2. Start all services:
```bash
docker-compose up --build
```

3. Access the application:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- WebSocket: ws://localhost:3002

### Local Development (without Docker)

1. Install dependencies:
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

2. Start PostgreSQL (ensure it's running on port 5432)

3. Run migrations:
```bash
cd backend
npm run migrate
```

4. Seed database:
```bash
npm run seed
```

5. Start services:
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev

# Terminal 3 - Simulator (optional)
cd backend
npm run simulate
```

## Project Structure

```
LivePulse/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── websocket/
│   │   └── jobs/
│   ├── migrations/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.tsx
│   └── package.json
└── docker-compose.yml
```

## API Endpoints

### Gyms
- `GET /api/gyms` - Get all gyms
- `GET /api/gyms/:id` - Get gym by ID

### Members
- `GET /api/members` - Get all members
- `GET /api/members/:id` - Get member by ID

### Check-ins
- `GET /api/checkins` - Get recent check-ins
- `POST /api/checkins` - Create check-in
- `PUT /api/checkins/:id/checkout` - Check out

### Analytics
- `GET /api/analytics/revenue-heatmap/:gymId` - 7-day revenue heatmap
- `GET /api/analytics/membership-distribution/:gymId` - Membership breakdown
- `GET /api/analytics/peak-hours/:gymId` - Peak hours analysis
- `GET /api/analytics/churn-risk/:gymId` - At-risk members

### Anomalies
- `GET /api/anomalies` - Get active anomalies
- `PUT /api/anomalies/:id/dismiss` - Dismiss anomaly
- `PUT /api/anomalies/:id/resolve` - Resolve anomaly

## WebSocket Events

### Client → Server
- `subscribe:gym` - Subscribe to gym updates

### Server → Client
- `checkin:new` - New check-in event
- `checkout:complete` - Check-out event
- `anomaly:detected` - New anomaly detected
- `occupancy:update` - Occupancy changed

## License

MIT
