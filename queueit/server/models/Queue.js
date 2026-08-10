const mongoose = require('mongoose');

// each person waiting in line is one of these
const queueEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  tokenNumber: Number,
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['waiting', 'served', 'skipped'],
    default: 'waiting',
  },
});

const queueSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  venueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Venue',
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isPaused: {
    type: Boolean,
    default: false,
  },
  averageServiceTime: {
    type: Number,
    default: 120, // seconds, used for ETA calc
  },
  lastTokenNumber: {
    type: Number,
    default: 0,
  },
  nowServingToken: {
    type: Number,
    default: null,
  },
  entries: [queueEntrySchema],
});

module.exports = mongoose.model('Queue', queueSchema);
