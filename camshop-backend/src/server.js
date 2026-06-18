require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');

const app = require('./app');
const connectDB = require('./config/db');
const initSockets = require('./sockets/chatSocket');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL || '*' },
  });
  initSockets(io);

  server.listen(PORT, () => {
    console.log(`Camshop backend running on port ${PORT}`);
  });
}

start();
