import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import Project from '../models/Project.js';

let wss = null;
const clients = new Map(); // Map<userId, Set<WebSocket>>
const projectSubscriptions = new Map(); // Map<projectId, Set<userId>>

export const initWebSocket = (server) => {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    let userId = null;
    let subscribedProjects = new Set();

    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);

        switch (data.type) {
          case 'AUTH':
            userId = handleAuth(ws, data.token);
            if (userId) {
              if (!clients.has(userId)) {
                clients.set(userId, new Set());
              }
              clients.get(userId).add(ws);
              ws.send(JSON.stringify({ type: 'AUTH_SUCCESS' }));
            } else {
              ws.send(JSON.stringify({ type: 'AUTH_ERROR', message: 'Invalid token' }));
            }
            break;

          case 'SUBSCRIBE_PROJECT':
            if (!userId) {
              ws.send(JSON.stringify({ type: 'ERROR', message: 'Not authenticated' }));
              return;
            }
            if (Project.isUserMember(data.projectId, userId)) {
              subscribedProjects.add(data.projectId);
              if (!projectSubscriptions.has(data.projectId)) {
                projectSubscriptions.set(data.projectId, new Set());
              }
              projectSubscriptions.get(data.projectId).add(userId);
              ws.send(JSON.stringify({ type: 'SUBSCRIBED', projectId: data.projectId }));
            }
            break;

          case 'UNSUBSCRIBE_PROJECT':
            subscribedProjects.delete(data.projectId);
            if (projectSubscriptions.has(data.projectId)) {
              projectSubscriptions.get(data.projectId).delete(userId);
            }
            break;

          case 'PING':
            ws.send(JSON.stringify({ type: 'PONG' }));
            break;

          default:
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (userId && clients.has(userId)) {
        clients.get(userId).delete(ws);
        if (clients.get(userId).size === 0) {
          clients.delete(userId);
        }
      }

      // Clean up project subscriptions
      subscribedProjects.forEach(projectId => {
        if (projectSubscriptions.has(projectId)) {
          projectSubscriptions.get(projectId).delete(userId);
        }
      });
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // Heartbeat interval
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
  return wss;
};

const handleAuth = (ws, token) => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return decoded.userId;
  } catch (error) {
    return null;
  }
};

export const broadcastToProject = (projectId, message) => {
  if (!wss || !projectSubscriptions.has(projectId)) return;

  const subscribers = projectSubscriptions.get(projectId);
  const messageStr = JSON.stringify(message);

  subscribers.forEach(userId => {
    if (clients.has(userId)) {
      clients.get(userId).forEach(ws => {
        if (ws.readyState === 1) { // OPEN
          ws.send(messageStr);
        }
      });
    }
  });
};

export const sendToUser = (userId, message) => {
  if (!wss || !clients.has(userId)) return;

  const messageStr = JSON.stringify(message);
  clients.get(userId).forEach(ws => {
    if (ws.readyState === 1) {
      ws.send(messageStr);
    }
  });
};

export const broadcast = (message) => {
  if (!wss) return;

  const messageStr = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(messageStr);
    }
  });
};
