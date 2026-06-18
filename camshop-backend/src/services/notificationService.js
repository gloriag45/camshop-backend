const Notification = require('../models/Notification');

let ioInstance = null;
function attachIO(io) {
  ioInstance = io;
}

async function notify(userId, type, text, extra = {}) {
  const notification = await Notification.create({ user: userId, type, text, ...extra });
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('notification', notification);
  }
  return notification;
}

module.exports = { notify, attachIO };
