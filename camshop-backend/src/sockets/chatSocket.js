const { verifyToken } = require('../utils/token');
const { Thread, Message } = require('../models/Chat');
const { attachIO } = require('../services/notificationService');

function initSockets(io) {
  attachIO(io);

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Missing auth token'));
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid auth token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('thread:join', (threadId) => {
      socket.join(`thread:${threadId}`);
    });

    socket.on('thread:leave', (threadId) => {
      socket.leave(`thread:${threadId}`);
    });

    socket.on('message:send', async ({ threadId, text }, ack) => {
      try {
        const thread = await Thread.findById(threadId);
        if (!thread || !thread.participants.some((p) => String(p) === String(socket.userId))) {
          return ack?.({ error: 'Not part of this conversation.' });
        }
        const message = await Message.create({ thread: threadId, sender: socket.userId, text, readBy: [socket.userId] });
        thread.lastMessage = text;
        thread.lastMessageAt = new Date();
        await thread.save();

        io.to(`thread:${threadId}`).emit('message:new', message);
        ack?.({ message });
      } catch (err) {
        ack?.({ error: 'Could not send message.' });
      }
    });
  });
}

module.exports = initSockets;
