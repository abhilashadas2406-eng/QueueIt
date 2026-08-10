const express = require('express');
const router = express.Router();
const Venue = require('../models/Venue');
const Queue = require('../models/Queue');
const { auth, adminOnly } = require('../middleware/auth');

// GET /api/venues - anyone can browse
router.get('/', async (req, res) => {
  const venues = await Venue.find();
  res.json(venues);
});

// GET /api/venues/:id/queues - show queues for a venue
router.get('/:id/queues', async (req, res) => {
  const queues = await Queue.find({ venueId: req.params.id });
  res.json(queues);
});

// POST /api/venues - admin creates a venue
router.post('/', auth, adminOnly, async (req, res) => {
  const { name, location, category } = req.body;
  const venue = await Venue.create({
    name,
    location,
    category,
    createdBy: req.user.id,
  });
  res.status(201).json(venue);
});

module.exports = router;
