const express = require('express');
const { body, validationResult } = require('express-validator');
const Inquiry = require('../models/Inquiry');

const router = express.Router();

// @route   POST /api/contact
// @desc    Submit a secure contact inquiry from the landing page
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Please provide a valid email'),
    body('message').trim().notEmpty().withMessage('Message is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    try {
      const { name, email, message } = req.body;
      const inquiry = await Inquiry.create({ name, email, message });
      res.status(201).json({ success: true, inquiry, message: 'Inquiry broadcast queued for admin review.' });
    } catch (error) {
      console.error('Contact submission error:', error);
      res.status(500).json({ success: false, message: 'Server error submitting inquiry.' });
    }
  }
);

module.exports = router;
