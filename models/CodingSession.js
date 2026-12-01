const mongoose = require('mongoose');

const codingSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    duration: {
      type: Number,
      required: [true, 'Please provide session duration in minutes'],
      min: [0, 'Duration cannot be negative'],
    },
    language: {
      type: String,
      trim: true,
      default: '',
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: ['coding', 'debugging', 'learning', 'reviewing'],
      default: 'coding',
    },
  },
  {
    timestamps: true,
  }
);

codingSessionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('CodingSession', codingSessionSchema);
