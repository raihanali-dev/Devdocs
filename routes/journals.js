const express = require('express');
const mongoose = require('mongoose');
const Journal = require('../models/Journal');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @route   GET /api/journals
// @desc    Get all journals for current user with optional search
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const filter = { user: userId };

    if (req.query.search && String(req.query.search).trim()) {
      const searchRegex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: searchRegex }, { content: searchRegex }];
    }

    const journals = await Journal.find(filter).sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: journals.length,
      data: journals,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching journals',
      error: error.message,
    });
  }
});

// @route   GET /api/journals/:id
// @desc    Get single journal entry by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid journal ID' });
    }

    const userId = req.user.id || req.user._id;
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ success: false, message: 'Journal entry not found' });
    }

    if (journal.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this journal' });
    }

    return res.status(200).json({
      success: true,
      data: journal,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching journal',
      error: error.message,
    });
  }
});

// @route   POST /api/journals
// @desc    Create a new journal entry
// @access  Private
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const payload = { ...req.body, user: userId };
    delete payload._id;

    const journal = await Journal.create(payload);

    return res.status(201).json({
      success: true,
      data: journal,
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
      message: 'Server error creating journal entry',
      error: error.message,
    });
  }
});

// @route   PUT /api/journals/:id
// @desc    Update a journal entry
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid journal ID' });
    }

    const userId = req.user.id || req.user._id;
    const existing = await Journal.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Journal entry not found' });
    }

    if (existing.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this journal' });
    }

    const updates = { ...req.body };
    delete updates.user;
    delete updates._id;

    const journal = await Journal.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      data: journal,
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
      message: 'Server error updating journal entry',
      error: error.message,
    });
  }
});

// @route   DELETE /api/journals/:id
// @desc    Delete a journal entry
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid journal ID' });
    }

    const userId = req.user.id || req.user._id;
    const journal = await Journal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ success: false, message: 'Journal entry not found' });
    }

    if (journal.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this journal' });
    }

    await journal.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Journal entry deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error deleting journal entry',
      error: error.message,
    });
  }
});

module.exports = router;
