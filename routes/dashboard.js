const express = require('express');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Project = require('../models/Project');
const Journal = require('../models/Journal');
const Goal = require('../models/Goal');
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

const formatDateKey = (date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// @route   GET /api/dashboard
// @desc    Get aggregated dashboard metrics and recent activities
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const [
      user,
      sessions,
      problemsSolved,
      activeProjects,
      completedGoals,
      recentProblems,
      recentJournals,
      recentGoals,
    ] = await Promise.all([
      User.findById(userId).select('currentStreak').lean(),
      Session.find({ user: userId }).lean(),
      Problem.countDocuments({ user: userId }),
      Project.countDocuments({ user: userId, status: { $ne: 'completed' } }),
      Goal.countDocuments({ user: userId, status: 'completed' }),
      Problem.find({ user: userId }).sort({ solvedAt: -1, createdAt: -1 }).limit(10).lean(),
      Journal.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(10).lean(),
      Goal.find({ user: userId }).sort({ updatedAt: -1, createdAt: -1 }).limit(10).lean(),
    ]);

    const totalCodingHours = Number(
      sessions.reduce((sum, s) => sum + getSessionHours(s), 0).toFixed(2)
    );

    const today = new Date();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hoursByDay = {};
    const weeklyData = [];

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = formatDateKey(d);
      hoursByDay[key] = 0;
      weeklyData.push({
        date: key,
        day: dayNames[d.getDay()],
        hours: 0,
      });
    }

    for (const session of sessions) {
      const sessionDate = new Date(session.date || session.createdAt);
      if (!Number.isNaN(sessionDate.getTime())) {
        const key = formatDateKey(sessionDate);
        if (Object.prototype.hasOwnProperty.call(hoursByDay, key)) {
          hoursByDay[key] += getSessionHours(session);
        }
      }
    }

    for (const entry of weeklyData) {
      entry.hours = Number(hoursByDay[entry.date].toFixed(2));
    }

    const recentActivities = [
      ...recentProblems.map((p) => ({
        _id: p._id,
        type: 'problem',
        title: p.name,
        difficulty: p.difficulty,
        platform: p.platform,
        date: p.solvedAt || p.createdAt,
      })),
      ...recentJournals.map((j) => ({
        _id: j._id,
        type: 'journal',
        title: j.title,
        date: j.date || j.createdAt,
      })),
      ...recentGoals.map((g) => ({
        _id: g._id,
        type: 'goal',
        title: g.title,
        status: g.status,
        typeCategory: g.type,
        date: g.completedAt || g.updatedAt || g.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    return res.status(200).json({
      success: true,
      data: {
        totalCodingHours,
        problemsSolved,
        currentStreak: user?.currentStreak || 0,
        activeProjects,
        completedGoals,
        recentActivities,
        weeklyData,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data',
      error: error.message,
    });
  }
});

module.exports = router;
