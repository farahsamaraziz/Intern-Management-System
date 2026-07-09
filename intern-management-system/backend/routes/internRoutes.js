const express = require('express');
const User = require('../models/User');
const Task = require('../models/Task');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/interns
// @desc    List all interns (with basic task progress summary)
// @access  Private/Admin
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const interns = await User.find({ role: 'intern' }).sort({ createdAt: -1 });

    const internsWithStats = await Promise.all(
      interns.map(async (intern) => {
        const tasks = await Task.find({ assignedTo: intern._id });
        const total = tasks.length;
        const completed = tasks.filter((t) => t.status === 'completed').length;
        const avgProgress = total
          ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / total)
          : 0;
        return {
          ...intern.toJSON(),
          taskStats: { total, completed, avgProgress },
        };
      })
    );

    res.json(internsWithStats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/interns/:id
// @desc    Get a single intern's profile
// @access  Private/Admin or the intern themself
router.get('/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const intern = await User.findOne({ _id: req.params.id, role: 'intern' });
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    res.json(intern);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   PUT /api/interns/:id
// @desc    Update an intern's profile (name/department/isActive)
// @access  Private/Admin
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name, department, isActive, joiningDate } = req.body;
    const intern = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'intern' },
      { name, department, isActive, joiningDate },
      { new: true, runValidators: true }
    );
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    res.json(intern);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   DELETE /api/interns/:id
// @desc    Remove an intern and their tasks
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const intern = await User.findOneAndDelete({ _id: req.params.id, role: 'intern' });
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    await Task.deleteMany({ assignedTo: req.params.id });
    res.json({ message: 'Intern removed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
