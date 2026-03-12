from flask import Blueprint, request, jsonify
from models import db
from models import Event, Registration
from services.qr_service import qr_service
from services.google_sheets_service import google_sheets_service
from datetime import datetime

bp = Blueprint('checkin', __name__, url_prefix='/api/checkin')

@bp.route('/scan', methods=['POST'])
def scan_checkin():
    """Check in using QR code scan"""
    try:
        data = request.get_json()
        qr_data = data.get('qr_data')

        if not qr_data:
            return jsonify({'success': False, 'error': 'QR code data required'}), 400

        # Verify QR code
        try:
            parsed_data = qr_service.verify_qr_code(qr_data)
        except Exception:
            return jsonify({'success': False, 'error': 'Invalid QR code'}), 400

        # Find registration
        registration = Registration.query.filter_by(
            unique_id=parsed_data['unique_id']
        ).first()

        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        # Check if already checked in
        if registration.checked_in:
            return jsonify({
                'success': True,
                'already_checked_in': True,
                'message': 'Already checked in',
                'data': {
                    'name': registration.name,
                    'email': registration.email,
                    'checked_in_at': registration.checked_in_at.isoformat() if registration.checked_in_at else None
                }
            }), 200

        # Perform check-in
        registration.checked_in = True
        registration.checked_in_at = datetime.utcnow()
        db.session.commit()

        # Update Google Sheets if enabled
        event = Event.query.get(registration.event_id)
        if event and registration.sheet_row_number:
            try:
                google_sheets_service.update_checkin_status(
                    event.google_sheet_id,
                    registration.sheet_row_number,
                    'Checked In',
                    registration.checked_in_at.isoformat()
                )
            except Exception as e:
                print(f"Warning: Failed to update Google Sheets: {e}")

        return jsonify({
            'success': True,
            'already_checked_in': False,
            'message': 'Check-in successful',
            'data': {
                'name': registration.name,
                'email': registration.email,
                'checked_in_at': registration.checked_in_at.isoformat(),
                'event_name': event.name if event else None
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/manual', methods=['POST'])
def manual_checkin():
    """Manual check-in using email or registration ID"""
    try:
        data = request.get_json()
        identifier = data.get('identifier')  # Can be email or unique_id
        event_id = data.get('event_id')

        if not identifier:
            return jsonify({'success': False, 'error': 'Email or ID required'}), 400

        # Find registration
        query = Registration.query
        if event_id:
            query = query.filter_by(event_id=event_id)

        registration = query.filter(
            (Registration.email == identifier) | (Registration.unique_id == identifier)
        ).first()

        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        # Check if already checked in
        if registration.checked_in:
            return jsonify({
                'success': True,
                'already_checked_in': True,
                'message': 'Already checked in',
                'data': registration.to_dict()
            }), 200

        # Perform check-in
        registration.checked_in = True
        registration.checked_in_at = datetime.utcnow()
        db.session.commit()

        # Update Google Sheets if enabled
        event = Event.query.get(registration.event_id)
        if event and registration.sheet_row_number:
            try:
                google_sheets_service.update_checkin_status(
                    event.google_sheet_id,
                    registration.sheet_row_number,
                    'Checked In',
                    registration.checked_in_at.isoformat()
                )
            except Exception as e:
                print(f"Warning: Failed to update Google Sheets: {e}")

        return jsonify({
            'success': True,
            'already_checked_in': False,
            'message': 'Check-in successful',
            'data': registration.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:registration_id>/undo', methods=['POST'])
def undo_checkin(registration_id):
    """Undo check-in for a registration"""
    try:
        registration = Registration.query.get(registration_id)
        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        registration.checked_in = False
        registration.checked_in_at = None
        db.session.commit()

        # Update Google Sheets if enabled
        event = Event.query.get(registration.event_id)
        if event and registration.sheet_row_number:
            try:
                google_sheets_service.update_checkin_status(
                    event.google_sheet_id,
                    registration.sheet_row_number,
                    '',
                    ''
                )
            except Exception as e:
                print(f"Warning: Failed to update Google Sheets: {e}")

        return jsonify({
            'success': True,
            'message': 'Check-in undone successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/event/<int:event_id>/list', methods=['GET'])
def get_checkins(event_id):
    """Get all check-ins for an event"""
    try:
        registrations = Registration.query.filter_by(event_id=event_id).all()

        checkins = [{
            'id': reg.id,
            'name': reg.name,
            'email': reg.email,
            'checked_in': reg.checked_in,
            'checked_in_at': reg.checked_in_at.isoformat() if reg.checked_in_at else None
        } for reg in registrations]

        return jsonify({
            'success': True,
            'count': len(checkins),
            'checked_in_count': sum(1 for c in checkins if c['checked_in']),
            'data': checkins
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
