const express = require('express');
const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// @route   GET /api/problems
// @desc    Get all problems for current user with optional filters
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { difficulty, topic, platform } = req.query;

    const filter = { user: userId };
    if (difficulty) filter.difficulty = difficulty;
    if (topic) filter.topic = topic;
    if (platform) filter.platform = platform;

    const problems = await Problem.find(filter).sort({ solvedAt: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: problems.length,
      data: problems,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching problems',
      error: error.message,
    });
  }
});

// @route   GET /api/problems/stats
// @desc    Get problem statistics for current user
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const problems = await Problem.find({ user: userId }).lean();

    const byDifficulty = { Easy: 0, Medium: 0, Hard: 0 };
    const byTopic = {};

    for (const problem of problems) {
      if (problem.difficulty) {
        const diffKey = problem.difficulty;
        byDifficulty[diffKey] = (byDifficulty[diffKey] || 0) + 1;
      }

      if (Array.isArray(problem.topics)) {
        for (const t of problem.topics) {
          if (t) byTopic[t] = (byTopic[t] || 0) + 1;
        }
      } else if (problem.topic) {
        byTopic[problem.topic] = (byTopic[problem.topic] || 0) + 1;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        total: problems.length,
        byDifficulty,
        byTopic,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching problem stats',
      error: error.message,
    });
  }
});

// @route   GET /api/problems/:id
// @desc    Get a single problem by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID' });
    }

    const userId = req.user.id || req.user._id;
    const problem = await Problem.findById(req.params.id);

    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    if (problem.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this problem' });
    }

    return res.status(200).json({
      success: true,
      data: problem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching problem',
      error: error.message,
    });
  }
});

// @route   POST /api/problems
// @desc    Create a new problem
// @access  Private
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const payload = { ...req.body, user: userId };
    delete payload._id;

    const problem = await Problem.create(payload);

    return res.status(201).json({
      success: true,
      data: problem,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return res.status(400).json({ success: false, message });
    }
    return res.status(500).json({
      success: false,
      message: 'Server error creating problem',
      error: error.message,
    });
  }
});

// @route   PUT /api/problems/:id
// @desc    Update a problem
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID' });
    }

    const userId = req.user.id || req.user._id;
    const existing = await Problem.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    if (existing.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this problem' });
    }

    const updates = { ...req.body };
    delete updates.user;
    delete updates._id;

    const problem = await Problem.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      data: problem,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return res.status(400).json({ success: false, message });
    }
    return res.status(500).json({
      success: false,
      message: 'Server error updating problem',
      error: error.message,
    });
  }
});

// @route   DELETE /api/problems/:id
// @desc    Delete a problem
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID' });
    }

    const userId = req.user.id || req.user._id;
    const problem = await Problem.findById(req.params.id);

    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    if (problem.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this problem' });
    }

    await problem.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Problem deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error deleting problem',
      error: error.message,
    });
  }
});

module.exports = router;
