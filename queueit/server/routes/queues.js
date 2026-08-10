const express = require('express');
const router = express.Router();
const Queue = require('../models/Queue');
const { auth, adminOnly } = require('../middleware/auth');

// small helper - figures out position + ETA for a waiting entry
function getPositionAndETA(queue, tokenNumber) {
  const waitingEntries = queue.entries.filter((e) => e.status === 'waiting');
  const index = waitingEntries.findIndex((e) => e.tokenNumber === tokenNumber);
  const position = index === -1 ? null : index + 1;
  const eta = position ? position * queue.averageServiceTime : 0;
  return { position, eta };
}

// admin creates a queue under a venue
router.post('/', auth, adminOnly, async (req, res) => {
  const { name, venueId, averageServiceTime } = req.body;
  const queue = await Queue.create({
    name,
    venueId,
    averageServiceTime: averageServiceTime || 120,
  });
  res.status(201).json(queue);
});

// POST /api/queues/:id/join
router.post('/:id/join', auth, async (req, res) => {
  try {
    const queue = await Queue.findById(req.params.id);
    if (!queue) return res.status(404).json({ message: 'Queue not found' });

    if (!queue.isActive || queue.isPaused) {
      return res.status(400).json({ message: 'Queue is not accepting joins right now' });
    }

    // don't let the same user join twice while waiting
    const alreadyIn = queue.entries.find(
      (e) => e.userId.toString() === req.user.id && e.status === 'waiting'
    );
    if (alreadyIn) {
      return res.status(400).json({ message: 'You are already in this queue', tokenNumber: alreadyIn.tokenNumber });
    }

    queue.lastTokenNumber += 1;
    const newEntry = {
      userId: req.user.id,
      tokenNumber: queue.lastTokenNumber,
      status: 'waiting',
    };
    queue.entries.push(newEntry);

    // if nobody is being served yet, this new person becomes "now serving" only
    // once an admin actually calls them - so we don't auto set it here

    await queue.save();

    const { position, eta } = getPositionAndETA(queue, newEntry.tokenNumber);

    res.status(201).json({
      tokenNumber: newEntry.tokenNumber,
      position,
      eta,
      queueLength: queue.entries.filter((e) => e.status === 'waiting').length,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// GET /api/queues/:id/status - poll this for live updates
router.get('/:id/status', async (req, res) => {
  try {
    const queue = await Queue.findById(req.params.id);
    if (!queue) return res.status(404).json({ message: 'Queue not found' });

    const waiting = queue.entries.filter((e) => e.status === 'waiting');

    // optional ?token=5 to get a specific user's position too
    let myStatus = null;
    if (req.query.token) {
      const tokenNum = Number(req.query.token);
      const entry = queue.entries.find((e) => e.tokenNumber === tokenNum);
      if (entry) {
        const { position, eta } = getPositionAndETA(queue, tokenNum);
        myStatus = { tokenNumber: tokenNum, status: entry.status, position, eta };
      }
    }

    res.json({
      queueId: queue._id,
      name: queue.name,
      isActive: queue.isActive,
      isPaused: queue.isPaused,
      nowServingToken: queue.nowServingToken,
      queueLength: waiting.length,
      myStatus,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// DELETE /api/queues/:id/leave
router.delete('/:id/leave', auth, async (req, res) => {
  try {
    const queue = await Queue.findById(req.params.id);
    if (!queue) return res.status(404).json({ message: 'Queue not found' });

    const entry = queue.entries.find(
      (e) => e.userId.toString() === req.user.id && e.status === 'waiting'
    );
    if (!entry) return res.status(400).json({ message: 'You are not in this queue' });

    // just removing them instead of a separate 'left' status - keeps the history simple
    queue.entries = queue.entries.filter((e) => e.tokenNumber !== entry.tokenNumber);
    await queue.save();

    res.json({ message: 'Left the queue' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
