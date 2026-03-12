from flask import Blueprint, request, jsonify
from models import db, Event
from services.google_sheets_service import google_sheets_service

bp = Blueprint('events', __name__, url_prefix='/api/events')

@bp.route('', methods=['GET'])
def get_events():
    """Get all events"""
    try:
        events = Event.query.filter_by(is_active=True).all()
        return jsonify({
            'success': True,
            'count': len(events),
            'data': [event.to_dict() for event in events]
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:event_id>', methods=['GET'])
def get_event(event_id):
    """Get a specific event"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        return jsonify({
            'success': True,
            'data': event.to_dict()
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('', methods=['POST'])
def create_event():
    """Create a new event"""
    try:
        data = request.get_json()

        # Validate required fields
        if not data.get('name'):
            return jsonify({'success': False, 'error': 'Event name is required'}), 400

        if not data.get('google_sheet_id'):
            return jsonify({'success': False, 'error': 'Google Sheet ID is required'}), 400

        # Verify Google Sheet access
        try:
            sheet_info = google_sheets_service.get_sheet_info(data['google_sheet_id'])
        except Exception as e:
            return jsonify({
                'success': False,
                'error': f'Cannot access Google Sheet: {str(e)}'
            }), 400

        # Create event
        event = Event(
            name=data['name'],
            description=data.get('description', ''),
            date=data.get('date', ''),
            time=data.get('time', ''),
            location=data.get('location', ''),
            google_sheet_id=data['google_sheet_id'],
            google_form_url=data.get('google_form_url', ''),
            email_header=data.get('email_header', ''),
            email_footer=data.get('email_footer', ''),
            email_content=data.get('email_content', '')
        )

        db.session.add(event)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Event created successfully',
            'data': event.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:event_id>', methods=['PUT'])
def update_event(event_id):
    """Update an event"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        data = request.get_json()

        # Update fields
        if 'name' in data:
            event.name = data['name']
        if 'description' in data:
            event.description = data['description']
        if 'date' in data:
            event.date = data['date']
        if 'time' in data:
            event.time = data['time']
        if 'location' in data:
            event.location = data['location']
        if 'google_sheet_id' in data:
            event.google_sheet_id = data['google_sheet_id']
        if 'google_form_url' in data:
            event.google_form_url = data['google_form_url']
        if 'email_header' in data:
            event.email_header = data['email_header']
        if 'email_footer' in data:
            event.email_footer = data['email_footer']
        if 'email_content' in data:
            event.email_content = data['email_content']

        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Event updated successfully',
            'data': event.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:event_id>', methods=['DELETE'])
def delete_event(event_id):
    """Delete an event (soft delete)"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        event.is_active = False
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Event deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/<int:event_id>/stats', methods=['GET'])
def get_event_stats(event_id):
    """Get statistics for an event"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        total_registrations = len(event.registrations)
        checked_in = sum(1 for r in event.registrations if r.checked_in)
        emails_sent = sum(1 for r in event.registrations if r.email_sent)

        return jsonify({
            'success': True,
            'data': {
                'total_registrations': total_registrations,
                'checked_in': checked_in,
                'not_checked_in': total_registrations - checked_in,
                'emails_sent': emails_sent,
                'emails_pending': total_registrations - emails_sent
            }
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
