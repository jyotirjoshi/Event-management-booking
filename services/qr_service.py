import qrcode
import os
import json
from io import BytesIO
import base64

class QRService:
    def __init__(self):
        self.qr_dir = 'static/qrcodes'
        self.ensure_directory()

    def ensure_directory(self):
        """Ensure QR code directory exists"""
        if not os.path.exists(self.qr_dir):
            os.makedirs(self.qr_dir, exist_ok=True)
            print(f"📁 Created QR codes directory: {self.qr_dir}")

    def generate_qr_code(self, unique_id, name, email, event_id):
        """Generate QR code for a registration"""
        try:
            # Create QR code data
            qr_data = {
                'unique_id': unique_id,
                'name': name,
                'email': email,
                'event_id': event_id
            }

            qr_string = json.dumps(qr_data)

            # Create QR code
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_H,
                box_size=10,
                border=4,
            )
            qr.add_data(qr_string)
            qr.make(fit=True)

            # Create image
            img = qr.make_image(fill_color="black", back_color="white")

            # Save to file
            filename = f"qr_{unique_id}.png"
            filepath = os.path.join(self.qr_dir, filename)
            img.save(filepath)

            print(f"[OK] Generated QR code for {name}")

            return {
                'filename': filename,
                'path': filepath,
                'url': f'/static/qrcodes/{filename}'
            }
        except Exception as e:
            print(f"[ERROR] Error generating QR code: {str(e)}")
            raise Exception(f"Failed to generate QR code: {str(e)}")

    def generate_qr_code_base64(self, unique_id, name, email, event_id):
        """Generate QR code as base64 string for email embedding"""
        try:
            # Create QR code data
            qr_data = {
                'unique_id': unique_id,
                'name': name,
                'email': email,
                'event_id': event_id
            }

            qr_string = json.dumps(qr_data)

            # Create QR code
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_H,
                box_size=10,
                border=4,
            )
            qr.add_data(qr_string)
            qr.make(fit=True)

            # Create image
            img = qr.make_image(fill_color="black", back_color="white")

            # Convert to base64
            buffered = BytesIO()
            img.save(buffered, format="PNG")
            img_base64 = base64.b64encode(buffered.getvalue()).decode()

            return f"data:image/png;base64,{img_base64}"
        except Exception as e:
            print(f"[ERROR] Error generating QR code base64: {str(e)}")
            raise Exception(f"Failed to generate QR code: {str(e)}")

    def verify_qr_code(self, qr_string):
        """Verify and parse QR code data"""
        try:
            data = json.loads(qr_string)

            if 'unique_id' not in data or 'email' not in data:
                raise ValueError("Invalid QR code format")

            return data
        except Exception as e:
            print(f"[ERROR] Error verifying QR code: {str(e)}")
            raise Exception("Invalid QR code")

# Singleton instance
qr_service = QRService()
