# LivePulse Setup Guide

## Quick Start with Docker (Recommended)

### Prerequisites
- Docker Desktop installed and running
- Docker Compose

### Steps

1. **Start all services**:
```bash
docker-compose up --build
```

This single command will:
- Start PostgreSQL database
- Start the backend API server
- Start the frontend React app
- Automatically network all services together

2. **Wait for services to start** (first time may take 2-3 minutes)

3. **Run migrations** (in a new terminal):
```bash
docker exec livepulse-backend npm run migrate
```

4. **Seed the database**:
```bash
docker exec livepulse-backend npm run seed
```

5. **Access the application**:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- WebSocket: ws://localhost:3002

6. **(Optional) Start the simulator**:
```bash
docker exec livepulse-backend npm run simulate
```

### Stop Services
```bash
docker-compose down
```

---

## Local Development (Without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 15
- npm or yarn

### Step 1: Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Configure PostgreSQL

1. Create a database:
```sql
CREATE DATABASE livepulse_db;
CREATE USER livepulse WITH PASSWORD 'livepulse123';
GRANT ALL PRIVILEGES ON DATABASE livepulse_db TO livepulse;
```

2. Update `.env` if needed with your database credentials

### Step 3: Run Migrations

```bash
cd backend
npm run migrate
```

### Step 4: Seed Database

```bash
npm run seed
```

### Step 5: Start Services

Open 3 separate terminals:

**Terminal 1 - Backend API**:
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend**:
```bash
cd frontend
npm run dev
```

**Terminal 3 - Simulator (Optional)**:
```bash
cd backend
npm run simulate
```

### Access the Application
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

---

## Project Structure

```
LivePulse/
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── db/              # Migrations and seed scripts
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── websocket/       # WebSocket handlers
│   │   ├── jobs/            # Background jobs (anomaly detection, simulator)
│   │   └── index.js         # Server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Dashboard and Analytics pages
│   │   ├── services/        # API and WebSocket clients
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   └── package.json
├── docker-compose.yml       # Docker services configuration
└── README.md
```

---

## Features Overview

### Module 1 - Live Operations Dashboard
✅ Real-time occupancy counter with WebSocket updates  
✅ 24-hour occupancy heatmap (last 7 days)  
✅ Revenue tracking and trends  
✅ Live activity feed (check-ins/check-outs)  
✅ Anomaly alerts (dismissable/resolvable)  

### Module 2 - Analytics Engine
✅ 7-day revenue heatmap  
✅ Membership distribution pie chart  
✅ Peak hours bar chart  
✅ Revenue volatility comparison  
✅ Churn risk table (members inactive 14+ days)  

### Module 3 - Anomaly Detection Engine
✅ Runs every 90 seconds  
✅ Zero check-ins detection (3+ hours)  
✅ Capacity breach alerts (>100% occupancy)  
✅ Revenue drop warnings (>50% below average)  

### Module 4 - Data Simulation Engine
✅ Realistic check-in patterns  
✅ Peak hour simulation (6-9 AM, 5-8 PM)  
✅ Random payment generation  
✅ Configurable intervals  

---

## Troubleshooting

### Docker Issues

**Services won't start**:
```bash
# Remove all containers and volumes
docker-compose down -v

# Rebuild
docker-compose up --build
```

**Database connection errors**:
- Ensure PostgreSQL container is healthy: `docker ps`
- Check logs: `docker logs livepulse-postgres`

**Port already in use**:
- Change ports in `docker-compose.yml` and `.env`

### Local Development Issues

**Migration fails**:
- Ensure PostgreSQL is running
- Check database credentials in `.env`
- Verify database exists

**WebSocket not connecting**:
- Check that backend is running on correct port
- Verify `VITE_WS_URL` in `.env`

**Frontend build errors**:
```bash
cd frontend
rm -rf node_modules
npm install
```

---

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://livepulse:livepulse123@localhost:5432/livepulse_db
PORT=3001
WS_PORT=3002
NODE_ENV=development
ANOMALY_CHECK_INTERVAL_MS=90000
SIMULATOR_INTERVAL_MS=10000
SIMULATOR_CHECKINS_PER_INTERVAL=30
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3002
```

---

## Testing the Application

1. **Check Dashboard**:
   - Select a gym from dropdown
   - Verify stats cards show data
   - Check activity feed updates

2. **Check Analytics**:
   - Navigate to Analytics page
   - Verify all charts render
   - Check churn risk table

3. **Test Real-time Updates**:
   - Start simulator
   - Watch activity feed update in real-time
   - Monitor occupancy changes

4. **Test Anomalies**:
   - Wait for anomaly detection to run
   - Dismiss or resolve alerts
   - Verify they disappear from list

---

## API Documentation

See README.md for complete API endpoint documentation.

---

## Support

For issues or questions:
1. Check the logs: `docker logs [container-name]`
2. Review environment variables
3. Verify all services are running
