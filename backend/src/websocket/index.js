let wss = null;
const subscribers = new Map(); // gymId -> Set of clients

export function initWebSocket(server) {
  wss = server;

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');
    
    ws.isAlive = true;
    ws.subscribedGyms = new Set();

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleMessage(ws, data);
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      // Unsubscribe from all gyms
      ws.subscribedGyms.forEach(gymId => {
        const subs = subscribers.get(gymId);
        if (subs) {
          subs.delete(ws);
          if (subs.size === 0) {
            subscribers.delete(gymId);
          }
        }
      });
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    // Send welcome message
    ws.send(JSON.stringify({ 
      type: 'connected', 
      message: 'Connected to LivePulse WebSocket server' 
    }));
  });

  // Heartbeat to detect broken connections
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(interval);
  });

  console.log('WebSocket server initialized');
}

function handleMessage(ws, data) {
  const { type, payload } = data;

  switch (type) {
    case 'subscribe:gym':
      subscribeToGym(ws, payload.gymId);
      break;
    
    case 'unsubscribe:gym':
      unsubscribeFromGym(ws, payload.gymId);
      break;
    
    default:
      console.log('Unknown message type:', type);
  }
}

function subscribeToGym(ws, gymId) {
  if (!gymId) return;

  if (!subscribers.has(gymId)) {
    subscribers.set(gymId, new Set());
  }
  
  subscribers.get(gymId).add(ws);
  ws.subscribedGyms.add(gymId);
  
  console.log(`Client subscribed to gym: ${gymId}`);
  ws.send(JSON.stringify({ 
    type: 'subscribed', 
    payload: { gymId } 
  }));
}

function unsubscribeFromGym(ws, gymId) {
  const subs = subscribers.get(gymId);
  if (subs) {
    subs.delete(ws);
    ws.subscribedGyms.delete(gymId);
    
    if (subs.size === 0) {
      subscribers.delete(gymId);
    }
  }
  
  console.log(`Client unsubscribed from gym: ${gymId}`);
}

// Broadcast functions
export function broadcastToGym(gymId, event) {
  const subs = subscribers.get(gymId);
  if (!subs) return;

  const message = JSON.stringify(event);
  subs.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(message);
    }
  });
}

export function broadcastToAll(event) {
  if (!wss) return;

  const message = JSON.stringify(event);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(message);
    }
  });
}

export function notifyCheckin(checkin) {
  broadcastToGym(checkin.gym_id, {
    type: 'checkin:new',
    payload: checkin
  });
}

export function notifyCheckout(checkin) {
  broadcastToGym(checkin.gym_id, {
    type: 'checkout:complete',
    payload: checkin
  });
}

export function notifyOccupancyUpdate(gymId, occupancy) {
  broadcastToGym(gymId, {
    type: 'occupancy:update',
    payload: { gymId, occupancy }
  });
}

export function notifyAnomaly(anomaly) {
  broadcastToGym(anomaly.gym_id, {
    type: 'anomaly:detected',
    payload: anomaly
  });
}
