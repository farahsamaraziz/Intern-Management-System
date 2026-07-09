const express = require('express');
const Task = require('../models/Task');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/tasks
// @desc    Admin creates/assigns a new task to an intern
// @access  Private/Admin
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, description, assignedTo, deadline } = req.body;
    if (!title || !assignedTo) {
      return res.status(400).json({ message: 'Title and assignedTo (intern id) are required' });
    }
    const task = await Task.create({
      title,
      description,
      assignedTo,
      assignedBy: req.user._id,
      deadline,
    });
    const populated = await task.populate('assignedTo', 'name email department');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/tasks
// @desc    Admin: get all tasks (optionally filter by ?internId=).
//          Intern: get only their own tasks.
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'admin') {
      if (req.query.internId) filter.assignedTo = req.query.internId;
    } else {
      filter.assignedTo = req.user._id;
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email department')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/tasks/:id
// @desc    Get a single task
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email department')
      .populate('assignedBy', 'name email');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role !== 'admin' && task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Admin: edit task details / leave feedback.
//          Intern: submit work, update their own progress/status.
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role === 'admin') {
      const { title, description, deadline, feedback, status } = req.body;
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (deadline !== undefined) task.deadline = deadline;
      if (feedback !== undefined) task.feedback = feedback;
      if (status !== undefined) task.status = status;
    } else {
      // Interns may only update their own task's progress/submission
      if (task.assignedTo.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const { progress, status, submissionText, submissionLink } = req.body;
      if (progress !== undefined) task.progress = Math.max(0, Math.min(100, progress));
      if (status !== undefined) task.status = status;
      if (submissionText !== undefined) task.submissionText = submissionText;
      if (submissionLink !== undefined) task.submissionLink = submissionLink;
      // Auto-complete when progress hits 100
      if (task.progress === 100) task.status = 'completed';
    }

    await task.save();
    const populated = await task.populate([
      { path: 'assignedTo', select: 'name email department' },
      { path: 'assignedBy', select: 'name email' },
    ]);
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Admin deletes a task
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
