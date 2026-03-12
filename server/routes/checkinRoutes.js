const express = require('express');
const router = express.Router();
const qrcodeService = require('../services/qrcodeService');
const googleSheetsService = require('../services/googleSheetsService');
const db = require('../utils/database');

/**
 * POST /api/checkin
 * Check in an attendee using QR code data
 */
router.post('/', async (req, res) => {
  try {
    const { qrData } = req.body;

    if (!qrData) {
      return res.status(400).json({
        success: false,
        error: 'QR code data is required'
      });
    }

    // Verify and parse QR code
    let parsedData;
    try {
      parsedData = qrcodeService.verifyQRCode(qrData);
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid QR code'
      });
    }

    // Find the registration
    const registration = db.getRegistrationById(parsedData.id) ||
                        db.getRegistrationByEmail(parsedData.email);

    if (!registration) {
      return res.status(404).json({
        success: false,
        error: 'Registration not found'
      });
    }

    // Check if already checked in
    if (registration.checkedIn) {
      return res.json({
        success: true,
        alreadyCheckedIn: true,
        message: 'Attendee already checked in',
        data: {
          name: registration.name,
          email: registration.email,
          checkInTime: registration.checkInTime,
          registration: registration
        }
      });
    }

    // Update check-in status
    registration.checkedIn = true;
    registration.checkInTime = new Date().toISOString();

    // Update in Google Sheets if row number is available
    if (registration.rowNumber) {
      try {
        await googleSheetsService.updateCheckInStatus(
          registration.rowNumber,
          'Checked In',
          registration.checkInTime
        );
      } catch (error) {
        console.error('Failed to update Google Sheets:', error.message);
        // Continue anyway - local check-in is successful
      }
    }

    res.json({
      success: true,
      alreadyCheckedIn: false,
      message: 'Check-in successful',
      data: {
        name: registration.name,
        email: registration.email,
        checkInTime: registration.checkInTime,
        registration: registration
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/checkin/:id
 * Get check-in status for a specific registration
 */
router.get('/:id', (req, res) => {
  const registrations = getRegistrations();
  const registration = registrations.find(r => r.id === req.params.id);

  if (!registration) {
    return res.status(404).json({
      success: false,
      error: 'Registration not found'
    });
  }

  res.json({
    success: true,
    data: {
      id: registration.id,
      name: registration.name,
      email: registration.email,
      checkedIn: registration.checkedIn || false,
      checkInTime: registration.checkInTime || null
    }
  });
});

/**
 * GET /api/checkin
 * Get all check-in statuses
 */
router.get('/', (req, res) => {
  const registrations = getRegistrations();

  const checkIns = registrations.map(r => ({
    id: r.id,
    name: r.name,
    email: r.email,
    checkedIn: r.checkedIn || false,
    checkInTime: r.checkInTime || null
  }));

  res.json({
    success: true,
    count: checkIns.length,
    checkedInCount: checkIns.filter(c => c.checkedIn).length,
    data: checkIns
  });
});

/**
 * POST /api/checkin/manual
 * Manually check in an attendee (by email or ID)
 */
router.post('/manual', async (req, res) => {
  try {
    const { identifier } = req.body; // Can be email or ID

    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: 'Email or ID is required'
      });
    }

    const registrations = getRegistrations();
    const registration = registrations.find(r =>
      r.id === identifier || r.email === identifier
    );

    if (!registration) {
      return res.status(404).json({
        success: false,
        error: 'Registration not found'
      });
    }

    // Check if already checked in
    if (registration.checkedIn) {
      return res.json({
        success: true,
        alreadyCheckedIn: true,
        message: 'Attendee already checked in',
        data: registration
      });
    }

    // Update check-in status
    registration.checkedIn = true;
    registration.checkInTime = new Date().toISOString();

    // Update in Google Sheets
    if (registration.rowNumber) {
      try {
        await googleSheetsService.updateCheckInStatus(
          registration.rowNumber,
          'Checked In',
          registration.checkInTime
        );
      } catch (error) {
        console.error('Failed to update Google Sheets:', error.message);
      }
    }

    res.json({
      success: true,
      message: 'Manual check-in successful',
      data: registration
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/checkin/:id
 * Undo check-in for a registration
 */
router.delete('/:id', async (req, res) => {
  try {
    const registrations = getRegistrations();
    const registration = registrations.find(r => r.id === req.params.id);

    if (!registration) {
      return res.status(404).json({
        success: false,
        error: 'Registration not found'
      });
    }

    // Reset check-in status
    registration.checkedIn = false;
    registration.checkInTime = null;

    // Update in Google Sheets
    if (registration.rowNumber) {
      try {
        await googleSheetsService.updateCheckInStatus(
          registration.rowNumber,
          '',
          ''
        );
      } catch (error) {
        console.error('Failed to update Google Sheets:', error.message);
      }
    }

    res.json({
      success: true,
      message: 'Check-in undone successfully',
      data: registration
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
