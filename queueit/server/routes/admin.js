const express = require('express');
const router = express.Router();
const Queue = require('../models/Queue');
const { auth, adminOnly } = require('../middleware/auth');

// everything here needs to be an admin
router.use(auth, adminOnly);

// GET /api/admin/queues/:id - full detail incl. all entries, for the dashboard
router.get('/queues/:id', async (req, res) => {
  const queue = await Queue.findById(req.params.id).populate('entries.userId', 'name email');
  if (!queue) return res.status(404).json({ message: 'Queue not found' });
  res.json(queue);
});

// PATCH /api/admin/queues/:id/serve - marks current person served, moves to next
router.patch('/queues/:id/serve', async (req, res) => {
  const queue = await Queue.findById(req.params.id);
  if (!queue) return res.status(404).json({ message: 'Queue not found' });

  // find the current "now serving" entry and mark it served
  if (queue.nowServingToken) {
    const current = queue.entries.find((e) => e.tokenNumber === queue.nowServingToken);
    if (current) current.status = 'served';
  }

  // pull the next waiting person to the front
  const next = queue.entries.find((e) => e.status === 'waiting');
  queue.nowServingToken = next ? next.tokenNumber : null;

  await queue.save();
  res.json({ nowServingToken: queue.nowServingToken });
});

// PATCH /api/admin/queues/:id/skip - skip whoever is currently up
router.patch('/queues/:id/skip', async (req, res) => {
  const queue = await Queue.findById(req.params.id);
  if (!queue) return res.status(404).json({ message: 'Queue not found' });

  if (queue.nowServingToken) {
    const current = queue.entries.find((e) => e.tokenNumber === queue.nowServingToken);
    if (current) current.status = 'skipped';
  }

  const next = queue.entries.find((e) => e.status === 'waiting');
  queue.nowServingToken = next ? next.tokenNumber : null;

  await queue.save();
  res.json({ nowServingToken: queue.nowServingToken });
});

// PATCH /api/admin/queues/:id/pause - toggle pause
router.patch('/queues/:id/pause', async (req, res) => {
  const queue = await Queue.findById(req.params.id);
  if (!queue) return res.status(404).json({ message: 'Queue not found' });

  queue.isPaused = !queue.isPaused;
  await queue.save();
  res.json({ isPaused: queue.isPaused });
});

// PATCH /api/admin/queues/:id/reset - clear the queue out completely
router.patch('/queues/:id/reset', async (req, res) => {
  const queue = await Queue.findById(req.params.id);
  if (!queue) return res.status(404).json({ message: 'Queue not found' });

  queue.entries = [];
  queue.lastTokenNumber = 0;
  queue.nowServingToken = null;
  await queue.save();
  res.json({ message: 'Queue reset' });
});

module.exports = router;
