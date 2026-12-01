const express = require('express');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// @route   GET /api/projects
// @desc    Get all projects for current user with optional status filter
// @access  Private
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const filter = { user: userId };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const projects = await Project.find(filter).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching projects',
      error: error.message,
    });
  }
});

// @route   GET /api/projects/:id
// @desc    Get single project by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const userId = req.user.id || req.user._id;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this project' });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching project',
      error: error.message,
    });
  }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const payload = { ...req.body, user: userId };
    delete payload._id;

    const project = await Project.create(payload);

    return res.status(201).json({
      success: true,
      data: project,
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
      message: 'Server error creating project',
      error: error.message,
    });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update a project
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const userId = req.user.id || req.user._id;
    const existing = await Project.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (existing.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this project' });
    }

    const updates = { ...req.body };
    delete updates.user;
    delete updates._id;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      data: project,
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
      message: 'Server error updating project',
      error: error.message,
    });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete a project
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const userId = req.user.id || req.user._id;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this project' });
    }

    await project.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error deleting project',
      error: error.message,
    });
  }
});

// @route   POST /api/projects/:id/tasks
// @desc    Add a task to a project
// @access  Private
router.post('/:id/tasks', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const userId = req.user.id || req.user._id;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this project' });
    }

    const { title, completed } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }

    project.tasks.push({
      title: String(title).trim(),
      completed: Boolean(completed),
    });

    await project.save();
    const addedTask = project.tasks[project.tasks.length - 1];

    return res.status(201).json({
      success: true,
      data: project,
      task: addedTask,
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
      message: 'Server error adding task',
      error: error.message,
    });
  }
});

// @route   PUT /api/projects/:id/tasks/:taskId
// @desc    Update or toggle a task within a project
// @access  Private
router.put('/:id/tasks/:taskId', async (req, res) => {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(req.params.id) ||
      !mongoose.Types.ObjectId.isValid(req.params.taskId)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid project or task ID' });
    }

    const userId = req.user.id || req.user._id;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this project' });
    }

    const task = project.tasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (req.body.title !== undefined) {
      const trimmedTitle = String(req.body.title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({ success: false, message: 'Task title cannot be empty' });
      }
      task.title = trimmedTitle;
    }

    if (req.body.completed !== undefined) {
      task.completed = Boolean(req.body.completed);
    } else if (req.body.title === undefined) {
      task.completed = !task.completed;
    }

    await project.save();

    return res.status(200).json({
      success: true,
      data: project,
      task,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error updating task',
      error: error.message,
    });
  }
});

// @route   DELETE /api/projects/:id/tasks/:taskId
// @desc    Remove a task from a project
// @access  Private
router.delete('/:id/tasks/:taskId', async (req, res) => {
  try {
    if (
      !mongoose.Types.ObjectId.isValid(req.params.id) ||
      !mongoose.Types.ObjectId.isValid(req.params.taskId)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid project or task ID' });
    }

    const userId = req.user.id || req.user._id;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this project' });
    }

    const task = project.tasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    project.tasks.pull({ _id: req.params.taskId });
    await project.save();

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error removing task',
      error: error.message,
    });
  }
});

module.exports = router;
