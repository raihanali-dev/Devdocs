const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide a journal title'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Please provide journal content'],
    },
    mood: {
      type: String,
      enum: ['productive', 'learning', 'struggling', 'neutral'],
      default: 'neutral',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    codingHours: {
      type: Number,
      min: [0, 'Coding hours cannot be negative'],
      default: 0,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

journalSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Journal', journalSchema);
