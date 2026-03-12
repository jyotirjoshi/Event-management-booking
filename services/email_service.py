import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.image import MIMEImage
import os
from datetime import datetime

class EmailService:
    def __init__(self):
        self.load_config()

    def load_config(self):
        """Load email configuration from database or environment"""
        try:
            from models import SystemConfig
            self.smtp_email = SystemConfig.get('smtp_email') or os.getenv('SMTP_EMAIL')
            self.smtp_password = SystemConfig.get('smtp_password') or os.getenv('SMTP_PASSWORD')
            self.smtp_server = SystemConfig.get('smtp_server') or os.getenv('SMTP_SERVER', 'smtp.gmail.com')
            self.smtp_port = int(SystemConfig.get('smtp_port') or os.getenv('SMTP_PORT', '587'))
            self.company_name = SystemConfig.get('company_name') or os.getenv('COMPANY_NAME', 'Event Management')
        except:
            # Fallback to environment variables
            self.smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
            self.smtp_port = int(os.getenv('SMTP_PORT', 587))
            self.smtp_email = os.getenv('SMTP_EMAIL')
            self.smtp_password = os.getenv('SMTP_PASSWORD')
            self.company_name = os.getenv('COMPANY_NAME', 'Event Management')

    def generate_email_html(self, registration, event, qr_code_base64, custom_header=None, custom_footer=None, custom_content=None):
        """Generate HTML email template"""

        header = custom_header or f"<h1>Welcome to {event.name}!</h1>"
        footer = custom_footer or f"<p>&copy; {datetime.now().year} {self.company_name}. All rights reserved.</p>"
        content = custom_content or f"<p>Thank you for registering for {event.name}. We're excited to have you!</p>"

        html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {{
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }}
        .container {{
            background-color: #ffffff;
            border-radius: 10px;
            padding: 0;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
        }}
        .content {{
            padding: 30px;
        }}
        .info-box {{
            background: #f8f9fa;
            border-left: 4px solid #667eea;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }}
        .info-box p {{
            margin: 8px 0;
        }}
        .info-box strong {{
            color: #667eea;
        }}
        .qr-section {{
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 10px;
            margin: 20px 0;
        }}
        .qr-code {{
            max-width: 300px;
            height: auto;
            border: 3px solid #667eea;
            border-radius: 10px;
            padding: 15px;
            background: white;
        }}
        .footer {{
            background: #2d3748;
            color: white;
            text-align: center;
            padding: 20px;
            font-size: 12px;
        }}
        .footer p {{
            margin: 5px 0;
        }}
        .important {{
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }}
        .important strong {{
            color: #856404;
        }}
        ul {{
            margin: 10px 0;
            padding-left: 20px;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            {header}
        </div>

        <div class="content">
            <h2>Hello {registration.name}! 👋</h2>

            {content}

            <div class="info-box">
                <p><strong>📅 Event:</strong> {event.name}</p>
                <p><strong>🕐 Date & Time:</strong> {event.date} at {event.time}</p>
                <p><strong>📍 Location:</strong> {event.location}</p>
            </div>

            <div class="qr-section">
                <h3>Your Check-in QR Code</h3>
                <p>Please save this QR code and show it at the event entrance for quick check-in.</p>
                <img src="{qr_code_base64}" alt="Check-in QR Code" class="qr-code">
                <p><small>Registration ID: {registration.unique_id}</small></p>
            </div>

            <div class="important">
                <strong>[WARN] Important Instructions:</strong>
                <ul>
                    <li>Save this email or take a screenshot of your QR code</li>
                    <li>Arrive 15 minutes before the event for check-in</li>
                    <li>Bring a valid ID for verification</li>
                    <li>Your QR code is unique - do not share it</li>
                </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
                <p>Need help? Contact us at <a href="mailto:{os.getenv('SUPPORT_EMAIL', self.smtp_email)}">{os.getenv('SUPPORT_EMAIL', self.smtp_email)}</a></p>
                <p><strong>See you at the event! 🎉</strong></p>
            </div>
        </div>

        <div class="footer">
            {footer}
        </div>
    </div>
</body>
</html>
        """
        return html

    def send_email(self, to_email, subject, html_content):
        """Send email using SMTP"""
        try:
            # Reload config to get latest settings
            self.load_config()

            if not self.smtp_email or not self.smtp_password:
                raise Exception("Email credentials not configured. Please configure in Settings (/settings)")

            # Create message
            msg = MIMEMultipart('alternative')
            msg['From'] = f"{self.company_name} <{self.smtp_email}>"
            msg['To'] = to_email
            msg['Subject'] = subject

            # Attach HTML content
            html_part = MIMEText(html_content, 'html')
            msg.attach(html_part)

            # Send email
            with smtplib.SMTP(self.smtp_server, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_email, self.smtp_password)
                server.send_message(msg)

            print(f"[OK] Email sent to {to_email}")
            return True
        except Exception as e:
            print(f"[ERROR] Error sending email to {to_email}: {str(e)}")
            raise Exception(f"Failed to send email: {str(e)}")

    def send_registration_email(self, registration, event, qr_code_base64):
        """Send registration confirmation email with QR code"""
        try:
            subject = f"Registration Confirmed: {event.name}"

            html_content = self.generate_email_html(
                registration,
                event,
                qr_code_base64,
                custom_header=event.email_header,
                custom_footer=event.email_footer,
                custom_content=event.email_content
            )

            return self.send_email(registration.email, subject, html_content)
        except Exception as e:
            print(f"[ERROR] Error sending registration email: {str(e)}")
            return False

    def send_bulk_emails(self, registrations, event, qr_service):
        """Send emails to multiple registrations"""
        results = {
            'total': len(registrations),
            'sent': 0,
            'failed': 0,
            'details': []
        }

        for registration in registrations:
            try:
                # Generate QR code
                qr_code_base64 = qr_service.generate_qr_code_base64(
                    registration.unique_id,
                    registration.name,
                    registration.email,
                    event.id
                )

                # Send email
                success = self.send_registration_email(registration, event, qr_code_base64)

                if success:
                    results['sent'] += 1
                    results['details'].append({
                        'email': registration.email,
                        'status': 'sent'
                    })
                else:
                    results['failed'] += 1
                    results['details'].append({
                        'email': registration.email,
                        'status': 'failed'
                    })

            except Exception as e:
                results['failed'] += 1
                results['details'].append({
                    'email': registration.email,
                    'status': 'error',
                    'error': str(e)
                })

        print(f"📧 Bulk email complete: {results['sent']} sent, {results['failed']} failed")
        return results

    def send_test_email(self, test_email):
        """Send a test email to verify configuration"""
        try:
            from types import SimpleNamespace
            from services.qr_service import qr_service

            # Create mock data
            mock_event = SimpleNamespace(
                name='Test Event',
                date='2024-12-31',
                time='6:00 PM',
                location='Test Location',
                email_header='<h1>🎉 Test Email</h1>',
                email_footer='<p>This is a test email</p>',
                email_content='<p>If you receive this email, your email configuration is working correctly!</p>'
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
            return self.send_registration_email(mock_registration, mock_event, qr_code_base64)
        except Exception as e:
            print(f"[ERROR] Error sending test email: {str(e)}")
            return False

# Singleton instance
email_service = EmailService()
