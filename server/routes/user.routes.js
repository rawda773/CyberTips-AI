const express = require('express');
const User = require('../models/User');
const Notification = require('../models/Notification');
const SecurityLog = require('../models/SecurityLog');
const { protect, verify2FA } = require('../middleware/auth');
const { profileValidation, changePasswordValidation } = require('../middleware/validation');

const router = express.Router();

// All routes here are protected and require verified 2FA session
router.use(protect);
router.use(verify2FA);

// @route   GET /api/users/profile
// @desc    Get current user profile
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        avatar: user.avatar || null
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching profile' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile details
router.put('/profile', profileValidation, async (req, res) => {
  const { name, email } = req.body;

  try {
    const user = await User.findById(req.user.id);

    if (name) user.name = name;
    if (email && email !== user.email) {
      // Check if email is already in use
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = email;
    }

    await user.save();

    await SecurityLog.create({
      eventType: 'profile_updated',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'User updated profile details',
      status: 'success'
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Server error updating profile' });
  }
});

// @route   PUT /api/users/change-password
// @desc    Change account password
router.put('/change-password', changePasswordValidation, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  try {
    const user = await User.findById(req.user.id).select('+password');

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      await SecurityLog.create({
        eventType: 'password_change_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Incorrect current password supplied',
        status: 'failed'
      });
      return res.status(400).json({ success: false, message: 'Incorrect current password' });
    }

    user.password = newPassword;
    await user.save();

    await SecurityLog.create({
      eventType: 'password_changed',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'User changed account password successfully',
      status: 'success'
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, message: 'Server error updating password' });
  }
});

// @route   GET /api/users/notifications
// @desc    Fetch notifications for current user
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching notifications' });
  }
});

// @route   PUT /api/users/notifications/:id/read
// @desc    Mark a notification as read
router.put('/notifications/:id/read', async (req, res) => {
  try {
    const notification = await Notification.findOne({ _id: req.params.id, userId: req.user.id });
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    notification.read = true;
    await notification.save();
    res.json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error updating notification' });
  }
});

// @route   DELETE /api/users/notifications/clear
// @desc    Clear all notifications for the user
router.delete('/notifications/clear', async (req, res) => {
  try {
    await Notification.deleteMany({ userId: req.user.id });
    res.json({ success: true, message: 'Notifications cleared' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error clearing notifications' });
  }
});

module.exports = router;
