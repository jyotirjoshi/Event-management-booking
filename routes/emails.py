from flask import Blueprint, request, jsonify
from models import db
from models import Event, Registration
from services.email_service import email_service
from services.qr_service import qr_service
from datetime import datetime

bp = Blueprint('emails', __name__, url_prefix='/api/emails')

@bp.route('/event/<int:event_id>/send-bulk', methods=['POST'])
def send_bulk_emails(event_id):
    """Send emails to all registrations for an event"""
    try:
        event = Event.query.get(event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        # Get registrations that haven't received email
        registrations = Registration.query.filter_by(
            event_id=event_id,
            email_sent=False
        ).all()

        if not registrations:
            return jsonify({
                'success': False,
                'error': 'No registrations pending email'
            }), 400

        # Send bulk emails
        results = email_service.send_bulk_emails(registrations, event, qr_service)

        # Update email sent status
        for reg in registrations:
            detail = next((d for d in results['details'] if d['email'] == reg.email), None)
            if detail and detail['status'] == 'sent':
                reg.email_sent = True
                reg.email_sent_at = datetime.utcnow()

        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Bulk emails sent',
            'results': results
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/registration/<int:registration_id>/send', methods=['POST'])
def send_single_email(registration_id):
    """Send email to a single registration"""
    try:
        registration = Registration.query.get(registration_id)
        if not registration:
            return jsonify({'success': False, 'error': 'Registration not found'}), 404

        event = Event.query.get(registration.event_id)
        if not event:
            return jsonify({'success': False, 'error': 'Event not found'}), 404

        # Generate QR code
        qr_code_base64 = qr_service.generate_qr_code_base64(
            registration.unique_id,
            registration.name,
            registration.email,
            event.id
        )

        # Send email
        success = email_service.send_registration_email(registration, event, qr_code_base64)

        if success:
            registration.email_sent = True
            registration.email_sent_at = datetime.utcnow()
            db.session.commit()

            return jsonify({
                'success': True,
                'message': 'Email sent successfully'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'Failed to send email'
            }), 500
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@bp.route('/test', methods=['POST'])
def send_test_email():
    """Send a test email"""
    try:
        data = request.get_json()
        test_email = data.get('email')

        if not test_email:
            return jsonify({'success': False, 'error': 'Email address required'}), 400

        # Create mock data for test
        from types import SimpleNamespace

        mock_event = SimpleNamespace(
            id=0,
            name='Test Event',
            date='2024-12-31',
            time='6:00 PM',
            location='Test Location',
            email_header='<h1>Test Event</h1>',
            email_footer='<p>This is a test email</p>',
            email_content='<p>This is a test email to verify your email configuration.</p>'
        )

        mock_registration = SimpleNamespace(
            unique_id='TEST-123',
            name='Test User',
            email=test_email
        )

        # Generate test QR code
        qr_code_base64 = qr_service.generate_qr_code_base64(
            'TEST-123',
            'Test User',
            test_email,
            0
        )

        # Send email
        success = email_service.send_registration_email(
            mock_registration,
            mock_event,
            qr_code_base64
        )

        if success:
            return jsonify({
                'success': True,
                'message': f'Test email sent to {test_email}'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'Failed to send test email'
            }), 500
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
