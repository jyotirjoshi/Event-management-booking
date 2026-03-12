const { google } = require('googleapis');

class GoogleSheetsService {
  constructor() {
    this.auth = null;
    this.sheets = null;
    this.initializeAuth();
  }

  initializeAuth() {
    try {
      // Initialize JWT auth with service account
      this.auth = new google.auth.JWT(
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        null,
        process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        ['https://www.googleapis.com/auth/spreadsheets']
      );

      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
      console.log('✅ Google Sheets API initialized');
    } catch (error) {
      console.error('❌ Error initializing Google Sheets API:', error.message);
    }
  }

  /**
   * Fetch all registrations from Google Sheet
   */
  async getRegistrations() {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: process.env.GOOGLE_SHEET_ID,
        range: 'Sheet1!A:Z', // Adjust range as needed
      });

      const rows = response.data.values;
      if (!rows || rows.length === 0) {
        return [];
      }

      // First row is headers
      const headers = rows[0];
      const registrations = [];

      // Convert rows to objects
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const registration = {};

        headers.forEach((header, index) => {
          registration[header.toLowerCase().replace(/\s+/g, '_')] = row[index] || '';
        });

        // Add row number for reference
        registration.rowNumber = i + 1;
        registrations.push(registration);
      }

      console.log(`📊 Fetched ${registrations.length} registrations from Google Sheets`);
      return registrations;
    } catch (error) {
      console.error('❌ Error fetching from Google Sheets:', error.message);
      throw new Error('Failed to fetch registrations from Google Sheets');
    }
  }

  /**
   * Update check-in status in Google Sheet
   */
  async updateCheckInStatus(rowNumber, status = 'Checked In', timestamp = new Date().toISOString()) {
    try {
      // Find the column index for check-in status (or create one)
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: process.env.GOOGLE_SHEET_ID,
        range: 'Sheet1!1:1',
      });

      const headers = response.data.values[0];
      let checkInColumnIndex = headers.indexOf('Check-in Status');
      let timestampColumnIndex = headers.indexOf('Check-in Time');

      // If columns don't exist, add them
      if (checkInColumnIndex === -1) {
        checkInColumnIndex = headers.length;
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: process.env.GOOGLE_SHEET_ID,
          range: `Sheet1!${this.columnToLetter(checkInColumnIndex)}1`,
          valueInputOption: 'RAW',
          resource: { values: [['Check-in Status']] },
        });
      }

      if (timestampColumnIndex === -1) {
        timestampColumnIndex = headers.length + (checkInColumnIndex === headers.length ? 1 : 0);
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: process.env.GOOGLE_SHEET_ID,
          range: `Sheet1!${this.columnToLetter(timestampColumnIndex)}1`,
          valueInputOption: 'RAW',
          resource: { values: [['Check-in Time']] },
        });
      }

      // Update the check-in status and timestamp
      await this.sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: process.env.GOOGLE_SHEET_ID,
        resource: {
          data: [
            {
              range: `Sheet1!${this.columnToLetter(checkInColumnIndex)}${rowNumber}`,
              values: [[status]],
            },
            {
              range: `Sheet1!${this.columnToLetter(timestampColumnIndex)}${rowNumber}`,
              values: [[timestamp]],
            },
          ],
          valueInputOption: 'RAW',
        },
      });

      console.log(`✅ Updated check-in status for row ${rowNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Error updating check-in status:', error.message);
      throw new Error('Failed to update check-in status in Google Sheets');
    }
  }

  /**
   * Convert column number to letter (0 -> A, 1 -> B, etc.)
   */
  columnToLetter(column) {
    let temp;
    let letter = '';
    while (column >= 0) {
      temp = column % 26;
      letter = String.fromCharCode(temp + 65) + letter;
      column = Math.floor(column / 26) - 1;
    }
    return letter;
  }
}

module.exports = new GoogleSheetsService();
