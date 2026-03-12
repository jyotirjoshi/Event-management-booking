const nodemailer = require('nodemailer');
const qrcodeService = require('./qrcodeService');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter
   */
  initializeTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      });

      console.log('✅ Email service initialized');
    } catch (error) {
      console.error('❌ Error initializing email service:', error.message);
    }
  }

  /**
   * Generate email HTML template with QR code
   * @param {Object} registration - Registration details
   * @param {String} qrCodeBase64 - Base64 encoded QR code
   * @param {Object} customData - Custom template data
   * @returns {String} - HTML email template
   */
  generateEmailTemplate(registration, qrCodeBase64, customData = {}) {
    const eventName = customData.eventName || process.env.EVENT_NAME || 'Our Event';
    const eventDate = customData.eventDate || process.env.EVENT_DATE || 'TBD';
    const eventLocation = customData.eventLocation || process.env.EVENT_LOCATION || 'TBD';
    const eventTime = customData.eventTime || '10:00 AM';

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .container {
            background-color: #f9f9f9;
            border-radius: 10px;
            padding: 30px;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            text-align: center;
            margin: -30px -30px 20px -30px;
        }
        .header h1 {
            margin: 0;
            font-size: 28px;
        }
        .content {
            background: white;
            padding: 20px;
            border-radius: 5px;
            margin-bottom: 20px;
        }
        .qr-section {
            text-align: center;
            padding: 20px;
            background: white;
            border-radius: 5px;
            margin-bottom: 20px;
        }
        .qr-code {
            max-width: 250px;
            height: auto;
            border: 3px solid #667eea;
            border-radius: 10px;
            padding: 10px;
            background: white;
        }
        .info-box {
            background: #e8f4f8;
            border-left: 4px solid #667eea;
            padding: 15px;
            margin: 15px 0;
            border-radius: 5px;
        }
        .info-box strong {
            color: #667eea;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
        }
        .button {
            display: inline-block;
            padding: 12px 30px;
            background: #667eea;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 10px 0;
        }
        .important {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 15px 0;
            border-radius: 5px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎉 ${eventName}</h1>
            <p>You're Registered!</p>
        </div>

        <div class="content">
            <h2>Hello ${registration.name || 'Attendee'}! 👋</h2>
            <p>Thank you for registering for <strong>${eventName}</strong>. We're excited to have you join us!</p>

            <div class="info-box">
                <p><strong>📅 Date:</strong> ${eventDate}</p>
                <p><strong>🕐 Time:</strong> ${eventTime}</p>
                <p><strong>📍 Location:</strong> ${eventLocation}</p>
            </div>

            ${customData.customMessage ? `<p>${customData.customMessage}</p>` : ''}
        </div>

        <div class="qr-section">
            <h3>Your Check-in QR Code</h3>
            <p>Please save this QR code and show it at the event entrance for quick check-in.</p>
            <img src="${qrCodeBase64}" alt="Check-in QR Code" class="qr-code">
            <p><small>Registration ID: ${registration.id}</small></p>
        </div>

        <div class="important">
            <strong>⚠️ Important:</strong>
            <ul style="margin: 10px 0;">
                <li>Save this email or take a screenshot of your QR code</li>
                <li>Arrive 15 minutes before the event for check-in</li>
                <li>Bring a valid ID for verification</li>
            </ul>
        </div>

        <div class="content">
            <h3>Need Help?</h3>
            <p>If you have any questions or need to make changes to your registration, please contact us at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a></p>

            <p>See you at the event! 🎊</p>
        </div>

        <div class="footer">
            <p>This is an automated email. Please do not reply directly to this message.</p>
            <p>&copy; ${new Date().getFullYear()} ${eventName}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * Send email to a single recipient
   * @param {Object} registration - Registration details with email
   * @param {String} qrCodeBase64 - Base64 encoded QR code
   * @param {Object} customData - Custom template data
   * @returns {Promise<Object>} - Email send result
   */
  async sendEmail(registration, qrCodeBase64, customData = {}) {
    try {
      const subject = customData.subject || `Your registration for ${process.env.EVENT_NAME}`;
      const html = this.generateEmailTemplate(registration, qrCodeBase64, customData);

      const mailOptions = {
        from: `"${process.env.EVENT_NAME}" <${process.env.EMAIL_FROM}>`,
        to: registration.email,
        subject: subject,
        html: html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent to ${registration.email}: ${info.messageId}`);

      return {
        success: true,
        messageId: info.messageId,
        recipient: registration.email
      };
    } catch (error) {
      console.error(`❌ Error sending email to ${registration.email}:`, error.message);
      return {
        success: false,
        error: error.message,
        recipient: registration.email
      };
    }
  }

  /**
   * Send bulk emails to multiple registrations
   * @param {Array} registrations - Array of registration objects
   * @param {Object} customData - Custom template data
   * @returns {Promise<Object>} - Bulk email send results
   */
  async sendBulkEmails(registrations, customData = {}) {
    const results = {
      total: registrations.length,
      sent: 0,
      failed: 0,
      details: []
    };

    for (const registration of registrations) {
      try {
        // Generate QR code for this registration
        const qrCode = await qrcodeService.generateQRCodeBase64(registration);

        // Send email with QR code
        const result = await this.sendEmail(registration, qrCode.base64, customData);

        if (result.success) {
          results.sent++;
        } else {
          results.failed++;
        }

        results.details.push(result);

        // Add small delay to avoid rate limiting
        await this.delay(100);
      } catch (error) {
        console.error(`Failed to send email to ${registration.email}:`, error.message);
        results.failed++;
        results.details.push({
          success: false,
          error: error.message,
          recipient: registration.email
        });
      }
    }

    console.log(`📧 Bulk email complete: ${results.sent} sent, ${results.failed} failed`);
    return results;
  }

  /**
   * Send a test email
   * @param {String} email - Test email address
   * @returns {Promise<Object>} - Test email result
   */
  async sendTestEmail(email) {
    const testRegistration = {
      id: 'TEST-' + Date.now(),
      name: 'Test User',
      email: email
    };

    const qrCode = await qrcodeService.generateQRCodeBase64(testRegistration);

    return await this.sendEmail(testRegistration, qrCode.base64, {
      customMessage: 'This is a test email. If you receive this, your email configuration is working correctly!'
    });
  }

  /**
   * Verify email configuration
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Email server connection verified');
      return { success: true, message: 'Email configuration is valid' };
    } catch (error) {
      console.error('❌ Email server connection failed:', error.message);
      return { success: false, message: error.message };
    }
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new EmailService();
