const express = require('express');
const mongoose = require('mongoose');
const Goal = require('../models/Goal');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// @route   GET /api/goals
// @desc    Get all goals for current user with optional filters
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { type, status } = req.query;

    const filter = { user: userId };
    if (type) filter.type = type;
    if (status) filter.status = status;

    const goals = await Goal.find(filter).sort({ deadline: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: goals.length,
      data: goals,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching goals',
      error: error.message,
    });
  }
});

// @route   GET /api/goals/stats
// @desc    Get goal statistics for current user
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const goals = await Goal.find({ user: userId }).lean();
    const now = new Date();

    let completed = 0;
    let pending = 0;
    let overdue = 0;

    for (const goal of goals) {
      if (goal.status === 'completed') {
        completed += 1;
      } else {
        pending += 1;
        if (goal.deadline && new Date(goal.deadline) < now) {
          overdue += 1;
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        total: goals.length,
        completed,
        pending,
        overdue,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching goal stats',
      error: error.message,
    });
  }
});

// @route   GET /api/goals/:id
// @desc    Get single goal by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID' });
    }

    const userId = req.user.id || req.user._id;
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }

    if (goal.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this goal' });
    }

    return res.status(200).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching goal',
      error: error.message,
    });
  }
});

// @route   POST /api/goals
// @desc    Create a new goal
// @access  Private
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const payload = { ...req.body, user: userId };
    delete payload._id;

    if (payload.status === 'completed' && !payload.completedAt) {
      payload.completedAt = new Date();
    }

    const goal = await Goal.create(payload);

    return res.status(201).json({
      success: true,
      data: goal,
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
      message: 'Server error creating goal',
      error: error.message,
    });
  }
});

// @route   PUT /api/goals/:id
// @desc    Update a goal
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID' });
    }

    const userId = req.user.id || req.user._id;
    const existing = await Goal.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }

    if (existing.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this goal' });
    }

    const updates = { ...req.body };
    delete updates.user;
    delete updates._id;

    if (updates.status === 'completed' && existing.status !== 'completed') {
      updates.completedAt = new Date();
    } else if (updates.status && updates.status !== 'completed' && existing.status === 'completed') {
      updates.completedAt = null;
    }

    const goal = await Goal.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      data: goal,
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
      message: 'Server error updating goal',
      error: error.message,
    });
  }
});

// @route   DELETE /api/goals/:id
// @desc    Delete a goal
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID' });
    }

    const userId = req.user.id || req.user._id;
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found' });
    }

    if (goal.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this goal' });
    }

    await goal.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Goal deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error deleting goal',
      error: error.message,
    });
  }
});

module.exports = router;
