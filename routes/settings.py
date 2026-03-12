from flask import Blueprint, request, jsonify
from models import db, SystemConfig
import json

bp = Blueprint('settings', __name__, url_prefix='/api/settings')

@bp.route('', methods=['GET'])
def get_settings():
    """Get all system settings (excluding sensitive data)"""
    try:
        settings = {
            'smtp_email': SystemConfig.get('smtp_email', ''),
            'smtp_server': SystemConfig.get('smtp_server', 'smtp.gmail.com'),
            'smtp_port': SystemConfig.get('smtp_port', '587'),
            'company_name': SystemConfig.get('company_name', 'Event Management'),
            'support_email': SystemConfig.get('support_email', ''),
            'google_configured': bool(SystemConfig.get('google_credentials')),
            'email_configured': bool(SystemConfig.get('smtp_password'))
        }

        return jsonify({
            'success': True,
            'data': settings
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('', methods=['POST'])
def update_settings():
    """Update system settings"""
    try:
        data = request.get_json()

        # Update SMTP settings
        if 'smtp_email' in data:
            SystemConfig.set('smtp_email', data['smtp_email'])

        if 'smtp_password' in data:
            SystemConfig.set('smtp_password', data['smtp_password'])

        if 'smtp_server' in data:
            SystemConfig.set('smtp_server', data['smtp_server'])

        if 'smtp_port' in data:
            SystemConfig.set('smtp_port', str(data['smtp_port']))

        # Update company settings
        if 'company_name' in data:
            SystemConfig.set('company_name', data['company_name'])

        if 'support_email' in data:
            SystemConfig.set('support_email', data['support_email'])

        # Update Google credentials
        if 'google_credentials' in data:
            try:
                # Validate JSON
                creds = json.loads(data['google_credentials'])
                if 'client_email' in creds and 'private_key' in creds:
                    SystemConfig.set('google_credentials', data['google_credentials'])
                else:
                    return jsonify({
                        'success': False,
                        'error': 'Invalid Google credentials format. Must contain client_email and private_key'
                    }), 400
            except json.JSONDecodeError:
                return jsonify({
                    'success': False,
                    'error': 'Invalid JSON format for Google credentials'
                }), 400

        return jsonify({
            'success': True,
            'message': 'Settings updated successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/test-email', methods=['POST'])
def test_email():
    """Test email configuration"""
    try:
        data = request.get_json()
        test_email = data.get('email')

        if not test_email:
            return jsonify({'success': False, 'error': 'Email address required'}), 400

        # Import here to avoid circular dependency
        from services.email_service import email_service

        # Try to send test email
        success = email_service.send_test_email(test_email)

        if success:
            return jsonify({
                'success': True,
                'message': f'Test email sent to {test_email}'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'Failed to send test email. Check your SMTP settings.'
            }), 500
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/test-google', methods=['POST'])
def test_google():
    """Test Google Sheets configuration"""
    try:
        data = request.get_json()
        sheet_id = data.get('sheet_id')

        if not sheet_id:
            return jsonify({'success': False, 'error': 'Sheet ID required'}), 400

        # Import here to avoid circular dependency
        from services.google_sheets_service import google_sheets_service

        # Try to access the sheet
        sheet_info = google_sheets_service.get_sheet_info(sheet_id)

        return jsonify({
            'success': True,
            'message': 'Successfully connected to Google Sheets',
            'data': sheet_info
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Failed to connect: {str(e)}'
        }), 500
