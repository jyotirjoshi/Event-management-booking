const express = require('express');
const router = express.Router();
const googleSheetsService = require('../services/googleSheetsService');
const qrcodeService = require('../services/qrcodeService');
const emailService = require('../services/emailService');
const db = require('../utils/database');

// Get registrations from database
const getRegistrations = () => db.getAllRegistrations();
const setRegistrations = (regs) => db.setRegistrations(regs);

// Backwards compatibility
let registrations = getRegistrations();

/**
 * GET /api/registrations
 * Get all registrations
 */
router.get('/', (req, res) => {
  const registrations = getRegistrations();
  res.json({
    success: true,
    count: registrations.length,
    data: registrations
  });
});

/**
 * POST /api/registrations/sync
 * Sync registrations from Google Sheets
 */
router.post('/sync', async (req, res) => {
  try {
    const sheetData = await googleSheetsService.getRegistrations();
    const registrations = getRegistrations();

    // Merge with existing registrations to preserve QR codes and check-in status
    const syncedRegistrations = sheetData.map(sheetReg => {
      // Try to find existing registration by email
      const existing = registrations.find(r => r.email === sheetReg.email);

      if (existing) {
        // Keep existing QR code and check-in status
        return {
          ...sheetReg,
          id: existing.id,
          qrCode: existing.qrCode,
          checkedIn: existing.checkedIn || false,
          checkInTime: existing.checkInTime || null
        };
      } else {
        // New registration
        return {
          ...sheetReg,
          id: qrcodeService.generateRegistrationId(),
          qrCode: null,
          checkedIn: false,
          checkInTime: null
        };
      }
    });

    setRegistrations(syncedRegistrations);

    res.json({
      success: true,
      message: 'Registrations synced successfully',
      count: syncedRegistrations.length,
      data: syncedRegistrations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/registrations/generate-qrcodes
 * Generate QR codes for all registrations
 */
router.post('/generate-qrcodes', async (req, res) => {
  try {
    const registrations = getRegistrations();
    const updates = [];

    for (let registration of registrations) {
      if (!registration.qrCode) {
        const qrCode = await qrcodeService.generateQRCode({
          id: registration.id,
          name: registration.name,
          email: registration.email
        });

        registration.qrCode = qrCode;
        updates.push(registration);
      }
    }

    res.json({
      success: true,
      message: 'QR codes generated successfully',
      generated: updates.length,
      total: registrations.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/registrations/send-emails
 * Send emails to all registrations (or specific ones)
 */
router.post('/send-emails', async (req, res) => {
  try {
    const { recipients, customData } = req.body;

    // Determine which registrations to send to
    let targetRegistrations = registrations;

    if (recipients && Array.isArray(recipients) && recipients.length > 0) {
      targetRegistrations = registrations.filter(r =>
        recipients.includes(r.email) || recipients.includes(r.id)
      );
    }

    if (targetRegistrations.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid recipients found'
      });
    }

    // Send bulk emails
    const results = await emailService.sendBulkEmails(targetRegistrations, customData);

    // Update registrations with QR codes and email sent status
    targetRegistrations.forEach(reg => {
      const detail = results.details.find(d => d.recipient === reg.email);
      if (detail && detail.success) {
        reg.emailSent = true;
        reg.emailSentAt = new Date().toISOString();
      }
    });

    res.json({
      success: true,
      message: 'Emails sent',
      results: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/registrations/send-test-email
 * Send a test email
 */
router.post('/send-test-email', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email address is required'
      });
    }

    const result = await emailService.sendTestEmail(email);

    res.json({
      success: result.success,
      message: result.success ? 'Test email sent successfully' : 'Failed to send test email',
      result: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/registrations/stats
 * Get registration statistics
 */
router.get('/stats', (req, res) => {
  const stats = {
    total: registrations.length,
    checkedIn: registrations.filter(r => r.checkedIn).length,
    notCheckedIn: registrations.filter(r => !r.checkedIn).length,
    emailsSent: registrations.filter(r => r.emailSent).length,
    emailsNotSent: registrations.filter(r => !r.emailSent).length,
  };

  res.json({
    success: true,
    data: stats
  });
});

/**
 * GET /api/registrations/:id
 * Get a specific registration by ID
 */
router.get('/:id', (req, res) => {
  const registration = registrations.find(r => r.id === req.params.id);

  if (!registration) {
    return res.status(404).json({
      success: false,
      error: 'Registration not found'
    });
  }

  res.json({
    success: true,
    data: registration
  });
});

/**
 * DELETE /api/registrations/:id
 * Delete a registration
 */
router.delete('/:id', (req, res) => {
  const index = registrations.findIndex(r => r.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: 'Registration not found'
    });
  }

  registrations.splice(index, 1);

  res.json({
    success: true,
    message: 'Registration deleted successfully'
  });
});

/**
 * GET /api/registrations/export/csv
 * Export registrations as CSV
 */
router.get('/export/csv', (req, res) => {
  if (registrations.length === 0) {
    return res.status(404).json({
      success: false,
      error: 'No registrations to export'
    });
  }

  // Create CSV header
  const headers = Object.keys(registrations[0]).filter(key => key !== 'qrCode');
  let csv = headers.join(',') + '\n';

  // Add rows
  registrations.forEach(reg => {
    const row = headers.map(header => {
      const value = reg[header];
      // Escape commas and quotes
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    });
    csv += row.join(',') + '\n';
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=registrations.csv');
  res.send(csv);
});

module.exports = router;
