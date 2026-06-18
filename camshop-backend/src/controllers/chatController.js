const { Thread, Message } = require('../models/Chat');

async function getMyThreads(req, res) {
  const threads = await Thread.find({ participants: req.user._id })
    .populate('participants', 'name role')
    .sort({ lastMessageAt: -1 });
  res.json({ threads });
}

async function startOrGetThread(req, res) {
  const { otherUserId, orderId } = req.body;
  let thread = await Thread.findOne({
    participants: { $all: [req.user._id, otherUserId], $size: 2 },
    ...(orderId && { relatedOrder: orderId }),
  });
  if (!thread) {
    thread = await Thread.create({
      participants: [req.user._id, otherUserId],
      relatedOrder: orderId || undefined,
    });
  }
  res.json({ thread });
}

async function getMessages(req, res) {
  const { threadId } = req.params;
  const thread = await Thread.findById(threadId);
  if (!thread || !thread.participants.some((p) => String(p) === String(req.user._id))) {
    return res.status(403).json({ message: 'Not part of this conversation.' });
  }
  const messages = await Message.find({ thread: threadId }).sort({ createdAt: 1 });
  res.json({ messages });
}

async function sendMessage(req, res) {
  const { threadId } = req.params;
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ message: 'Message text is required.' });

  const thread = await Thread.findById(threadId);
  if (!thread || !thread.participants.some((p) => String(p) === String(req.user._id))) {
    return res.status(403).json({ message: 'Not part of this conversation.' });
  }

  const message = await Message.create({ thread: threadId, sender: req.user._id, text, readBy: [req.user._id] });
  thread.lastMessage = text;
  thread.lastMessageAt = new Date();
  await thread.save();

  // Real-time push happens in sockets/chatSocket.js when called from there;
  // this REST route is the fallback for clients not using sockets.
  res.status(201).json({ message });
}

module.exports = { getMyThreads, startOrGetThread, getMessages, sendMessage };
