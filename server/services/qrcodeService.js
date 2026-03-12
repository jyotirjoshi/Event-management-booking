const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class QRCodeService {
  constructor() {
    this.qrCodeDir = path.join(__dirname, '../qrcodes');
    this.ensureQRCodeDirectory();
  }

  /**
   * Ensure QR code directory exists
   */
  ensureQRCodeDirectory() {
    if (!fs.existsSync(this.qrCodeDir)) {
      fs.mkdirSync(this.qrCodeDir, { recursive: true });
      console.log('📁 Created QR codes directory');
    }
  }

  /**
   * Generate a unique ID for registration
   */
  generateRegistrationId() {
    return uuidv4();
  }

  /**
   * Generate QR code for a registration
   * @param {Object} registration - Registration details
   * @returns {Promise<Object>} - QR code data
   */
  async generateQRCode(registration) {
    try {
      const registrationId = registration.id || this.generateRegistrationId();

      // Create QR code data
      const qrData = {
        id: registrationId,
        name: registration.name,
        email: registration.email,
        timestamp: new Date().toISOString(),
      };

      const qrCodeString = JSON.stringify(qrData);
      const filename = `qr_${registrationId}.png`;
      const filePath = path.join(this.qrCodeDir, filename);

      // Generate QR code image
      await QRCode.toFile(filePath, qrCodeString, {
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'H'
      });

      console.log(`✅ Generated QR code for ${registration.name}`);

      return {
        id: registrationId,
        filename: filename,
        path: filePath,
        url: `/qrcodes/${filename}`,
        data: qrData
      };
    } catch (error) {
      console.error('❌ Error generating QR code:', error.message);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Generate QR codes for multiple registrations
   * @param {Array} registrations - Array of registration objects
   * @returns {Promise<Array>} - Array of QR code data
   */
  async generateBulkQRCodes(registrations) {
    const qrCodes = [];

    for (const registration of registrations) {
      try {
        const qrCode = await this.generateQRCode(registration);
        qrCodes.push({
          registration,
          qrCode
        });
      } catch (error) {
        console.error(`Failed to generate QR code for ${registration.name}:`, error.message);
      }
    }

    console.log(`✅ Generated ${qrCodes.length} QR codes out of ${registrations.length} registrations`);
    return qrCodes;
  }

  /**
   * Generate QR code as base64 string (for email embedding)
   * @param {Object} registration - Registration details
   * @returns {Promise<String>} - Base64 encoded QR code
   */
  async generateQRCodeBase64(registration) {
    try {
      const registrationId = registration.id || this.generateRegistrationId();

      const qrData = {
        id: registrationId,
        name: registration.name,
        email: registration.email,
        timestamp: new Date().toISOString(),
      };

      const qrCodeString = JSON.stringify(qrData);

      // Generate QR code as base64
      const base64Image = await QRCode.toDataURL(qrCodeString, {
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'H'
      });

      return {
        id: registrationId,
        base64: base64Image,
        data: qrData
      };
    } catch (error) {
      console.error('❌ Error generating QR code base64:', error.message);
      throw new Error('Failed to generate QR code base64');
    }
  }

  /**
   * Verify QR code data
   * @param {String} qrDataString - QR code data as string
   * @returns {Object} - Parsed QR data
   */
  verifyQRCode(qrDataString) {
    try {
      const data = JSON.parse(qrDataString);

      if (!data.id || !data.email) {
        throw new Error('Invalid QR code format');
      }

      return data;
    } catch (error) {
      console.error('❌ Error verifying QR code:', error.message);
      throw new Error('Invalid QR code');
    }
  }

  /**
   * Clean up old QR codes
   */
  cleanupOldQRCodes(daysOld = 30) {
    try {
      const files = fs.readdirSync(this.qrCodeDir);
      const now = Date.now();
      const maxAge = daysOld * 24 * 60 * 60 * 1000;
      let deletedCount = 0;

      files.forEach(file => {
        const filePath = path.join(this.qrCodeDir, file);
        const stats = fs.statSync(filePath);
        const age = now - stats.mtimeMs;

        if (age > maxAge) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      });

      console.log(`🧹 Cleaned up ${deletedCount} old QR codes`);
      return deletedCount;
    } catch (error) {
      console.error('❌ Error cleaning up QR codes:', error.message);
      throw new Error('Failed to cleanup QR codes');
    }
  }
}

module.exports = new QRCodeService();
