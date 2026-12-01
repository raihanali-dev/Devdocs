const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Please provide a problem name'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Please select a difficulty level'],
    },
    topic: {
      type: String,
      required: [true, 'Please select a topic'],
      enum: [
        'Array',
        'Linked List',
        'Stack',
        'Queue',
        'Tree',
        'Graph',
        'Dynamic Programming',
        'Greedy',
        'Backtracking',
        'Binary Search',
        'Sorting',
        'Hashing',
        'String',
        'Math',
        'Bit Manipulation',
        'Heap',
        'Trie',
        'Two Pointers',
        'Sliding Window',
        'Other',
      ],
    },
    platform: {
      type: String,
      enum: ['LeetCode', 'HackerRank', 'CodeForces', 'GeeksForGeeks', 'Other'],
      default: 'LeetCode',
    },
    link: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
    solved: {
      type: Boolean,
      default: true,
    },
    solvedAt: {
      type: Date,
      default: Date.now,
    },
    timeSpent: {
      type: Number,
      min: [0, 'Time spent cannot be negative'],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

problemSchema.index({ user: 1, solvedAt: -1 });
problemSchema.index({ user: 1, topic: 1, difficulty: 1 });

module.exports = mongoose.model('Problem', problemSchema);
