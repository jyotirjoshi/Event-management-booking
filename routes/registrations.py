from flask import Blueprint, request, jsonify
from models import db
from models import Event, Registration
from services.google_sheets_service import google_sheets_service
from services.qr_service import qr_service
from datetime import datetime
import uuid
import json

bp = Blueprint('registrations', __name__, url_prefix='/api/registrations')

@bp.route('/event/<int:event_id>', methods=['GET'])
def get_registrations(event_id):
    """Get all registrations for an event"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        registrations = Registration.query.filter_by(event_id=event_id).all()

        return jsonify({
            'success': True,
            'count': len(registrations),
            'data': [reg.to_dict() for reg in registrations]
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/event/<int:event_id>/sync', methods=['POST'])
def sync_from_sheets(event_id):
    """Sync registrations from Google Sheets"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        # Fetch data from Google Sheets
        sheet_data = google_sheets_service.get_registrations(event.google_sheet_id)

        synced_count = 0
        updated_count = 0

        for idx, row in enumerate(sheet_data, start=2):  # Start from 2 (row 1 is headers)
            # Extract common fields
            email = row.get('Email', row.get('email', row.get('Email Address', ''))).strip()

            if not email:
                continue

            name = row.get('Name', row.get('name', row.get('Full Name', ''))).strip()
            phone = row.get('Phone', row.get('phone', row.get('Phone Number', ''))).strip()

            # Check if registration already exists
            existing = Registration.query.filter_by(
                event_id=event_id,
                email=email
            ).first()

            if existing:
                # Update existing registration
                existing.name = name or existing.name
                existing.phone = phone or existing.phone
                existing.sheet_row_number = idx
                updated_count += 1
            else:
                # Create new registration
                unique_id = str(uuid.uuid4())

                # Store additional data as JSON
                additional_data = {k: v for k, v in row.items()
                                 if k.lower() not in ['name', 'email', 'phone', 'timestamp']}

                registration = Registration(
                    event_id=event_id,
                    unique_id=unique_id,
                    name=name,
                    email=email,
                    phone=phone,
                    additional_data=json.dumps(additional_data),
                    sheet_row_number=idx
                )

                # Generate QR code
                try:
                    qr_data = qr_service.generate_qr_code(
                        unique_id, name, email, event_id
                    )
                    registration.qr_code_path = qr_data['url']
                except Exception as qr_error:
                    print(f"Warning: Failed to generate QR code: {qr_error}")

                db.session.add(registration)
                synced_count += 1

        db.session.commit()

        return jsonify({
            'success': True,
            'message': f'Synced successfully',
            'synced': synced_count,
            'updated': updated_count,
            'total': len(sheet_data)
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:registration_id>', methods=['GET'])
def get_registration(registration_id):
    """Get a specific registration"""
    try:
        registration = Registration.query.get(registration_id)
        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        return jsonify({
            'success': True,
            'data': registration.to_dict()
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:registration_id>', methods=['DELETE'])
def delete_registration(registration_id):
    """Delete a registration"""
    try:
        registration = Registration.query.get(registration_id)
        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        db.session.delete(registration)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Registration deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/event/<int:event_id>/export', methods=['GET'])
def export_registrations(event_id):
    """Export registrations as CSV"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        registrations = Registration.query.filter_by(event_id=event_id).all()

        if not registrations:
            return jsonify({'success': False, 'error': 'No registrations to export'}), 404

        # Create CSV
        csv_lines = ['Name,Email,Phone,Checked In,Check-in Time,Registration Time']

        for reg in registrations:
            line = f'"{reg.name}","{reg.email}","{reg.phone or ""}","{reg.checked_in}","{reg.checked_in_at or ""}","{reg.registered_at}"'
            csv_lines.append(line)

        csv_content = '\n'.join(csv_lines)

        return csv_content, 200, {
            'Content-Type': 'text/csv',
            'Content-Disposition': f'attachment; filename=registrations_{event_id}.csv'
        }
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
