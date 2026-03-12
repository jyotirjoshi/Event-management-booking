import gspread
from oauth2client.service_account import ServiceAccountCredentials
import json
import os

class GoogleSheetsService:
    def __init__(self):
        self.client = None

    def initialize(self):
        """Initialize with credentials from database or file"""
        try:
            # Try to get from database first
            try:
                from models import SystemConfig
                google_creds = SystemConfig.get('google_credentials')

                if google_creds:
                    # Use credentials from database
                    creds_dict = json.loads(google_creds)
                    scope = [
                        'https://spreadsheets.google.com/feeds',
                        'https://www.googleapis.com/auth/drive'
                    ]
                    creds = ServiceAccountCredentials.from_json_keyfile_dict(creds_dict, scope)
                    self.client = gspread.authorize(creds)
                    print("[OK] Google Sheets API initialized from database")
                    return True
            except:
                pass  # Database not available or no credentials

            # Fall back to credentials.json file
            creds_file = 'credentials.json'
            if os.path.exists(creds_file):
                scope = [
                    'https://spreadsheets.google.com/feeds',
                    'https://www.googleapis.com/auth/drive'
                ]
                creds = ServiceAccountCredentials.from_json_keyfile_name(creds_file, scope)
                self.client = gspread.authorize(creds)
                print("[OK] Google Sheets API initialized from file")
                return True
            else:
                print("[WARN]  Google Sheets not configured. Configure in Settings at /settings")
                return False
        except Exception as e:
            print(f"[ERROR] Error initializing Google Sheets API: {str(e)}")
            return False

    def ensure_initialized(self):
        """Ensure client is initialized before use"""
        if not self.client:
            if not self.initialize():
                raise Exception("Google Sheets not configured. Please add credentials in Settings (/settings)")

    def get_registrations(self, sheet_id):
        """Fetch all registrations from a Google Sheet"""
        self.ensure_initialized()

        try:
            sheet = self.client.open_by_key(sheet_id).sheet1
            all_records = sheet.get_all_records()

            print(f"📊 Fetched {len(all_records)} registrations from Google Sheets")
            return all_records
        except Exception as e:
            print(f"[ERROR] Error fetching from Google Sheets: {str(e)}")
            raise Exception(f"Failed to fetch registrations: {str(e)}")

    def update_checkin_status(self, sheet_id, row_number, status, timestamp):
        """Update check-in status in Google Sheet"""
        self.ensure_initialized()

        try:
            sheet = self.client.open_by_key(sheet_id).sheet1

            # Get headers to find check-in columns
            headers = sheet.row_values(1)

            # Find or create check-in status column
            if 'Check-in Status' not in headers:
                col_index = len(headers) + 1
                sheet.update_cell(1, col_index, 'Check-in Status')
                sheet.update_cell(1, col_index + 1, 'Check-in Time')
            else:
                col_index = headers.index('Check-in Status') + 1

            # Update the status
            sheet.update_cell(row_number, col_index, status)
            sheet.update_cell(row_number, col_index + 1, timestamp)

            print(f"[OK] Updated check-in status for row {row_number}")
            return True
        except Exception as e:
            print(f"[ERROR] Error updating Google Sheets: {str(e)}")
            raise Exception(f"Failed to update check-in status: {str(e)}")

    def get_sheet_info(self, sheet_id):
        """Get information about a Google Sheet"""
        self.ensure_initialized()

        try:
            sheet = self.client.open_by_key(sheet_id)
            worksheet = sheet.sheet1

            return {
                'title': sheet.title,
                'url': sheet.url,
                'total_rows': worksheet.row_count,
                'total_cols': worksheet.col_count,
                'headers': worksheet.row_values(1)
            }
        except Exception as e:
            print(f"[ERROR] Error getting sheet info: {str(e)}")
            raise Exception(f"Failed to get sheet info: {str(e)}")

# Singleton instance
google_sheets_service = GoogleSheetsService()
