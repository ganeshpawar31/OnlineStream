const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const apiRoutes = require('./routes/api');
const setupSocket = require('./socket/socketHandler');
const { getLocalIpAddress } = require('./utils/network');

const app = express();
const server = http.createServer(app);

// CORS configuration for local network devices
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'Range']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files securely if needed (or via API endpoint)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve static background image and frontend assets when built
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDistPath));
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api', apiRoutes);

// Global Express Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

// SPA Fallback for client routes (e.g. /room/ABX72K)
app.use((req, res) => {
  const indexPath = path.join(clientDistPath, 'index.html');
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>LocalWatch Server</title>
          <style>
            body { background: #080808; color: #fff; font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            h1 { color: #E5093F; }
            code { background: #141414; padding: 4px 8px; border-radius: 4px; color: #B3B3B3; }
          </style>
        </head>
        <body>
          <h1>LocalWatch Server Running</h1>
          <p>Local IP: <code>http://${getLocalIpAddress()}:${process.env.PORT || 5000}</code></p>
          <p>Please build the frontend using <code>npm run build</code> inside <code>client/</code> directory.</p>
        </body>
      </html>
    `);
  }
});

// Setup WebSockets
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

setupSocket(io);
app.set('io', io);

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => {
  const localIp = getLocalIpAddress();
  console.log(`\n==================================================`);
  console.log(`🚀 LocalWatch Server running locally!`);
  console.log(`📡 Local Host IP: http://${localIp}:${PORT}`);
  console.log(`💻 Local Machine: http://localhost:${PORT}`);
  console.log(`==================================================\n`);
});
