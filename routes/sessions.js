const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/CodingSession');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

const getSessionHours = (session) => {
  if (typeof session.hours === 'number') return session.hours;
  if (typeof session.durationHours === 'number') return session.durationHours;
  if (typeof session.duration === 'number') return session.duration / 60;
  return 0;
};

const roundHours = (hours) => Number(hours.toFixed(2));

// @route   GET /api/sessions
// @desc    Get latest 50 coding sessions for current user
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const sessions = await Session.find({ user: userId })
      .sort({ date: -1, createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching sessions',
      error: error.message,
    });
  }
});

// @route   GET /api/sessions/stats
// @desc    Get coding session statistics for current user
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const sessions = await Session.find({ user: userId }).lean();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(todayStart.getDate() - todayStart.getDay());

    let totalHours = 0;
    let thisWeekHours = 0;
    let todayHours = 0;
    const activeDays = new Set();

    for (const session of sessions) {
      const hours = getSessionHours(session);
      const sessionDate = new Date(session.date || session.createdAt);

      totalHours += hours;

      if (!Number.isNaN(sessionDate.getTime())) {
        const dayKey = `${sessionDate.getFullYear()}-${String(sessionDate.getMonth() + 1).padStart(2, '0')}-${String(sessionDate.getDate()).padStart(2, '0')}`;
        activeDays.add(dayKey);

        if (sessionDate >= todayStart) {
          todayHours += hours;
        }
        if (sessionDate >= weekStart) {
          thisWeekHours += hours;
        }
      }
    }

    const avgDaily = activeDays.size > 0 ? totalHours / activeDays.size : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalHours: roundHours(totalHours),
        thisWeekHours: roundHours(thisWeekHours),
        todayHours: roundHours(todayHours),
        avgDaily: roundHours(avgDaily),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching session stats',
      error: error.message,
    });
  }
});

// @route   POST /api/sessions
// @desc    Create a new coding session
// @access  Private
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const payload = { ...req.body, user: userId };
    delete payload._id;

    const session = await Session.create(payload);

    return res.status(201).json({
      success: true,
      data: session,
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
      message: 'Server error creating session',
      error: error.message,
    });
  }
});

// @route   DELETE /api/sessions/:id
// @desc    Delete a coding session
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID' });
    }

    const userId = req.user.id || req.user._id;
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (session.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this session' });
    }

    await session.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Session deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error deleting session',
      error: error.message,
    });
  }
});

module.exports = router;
