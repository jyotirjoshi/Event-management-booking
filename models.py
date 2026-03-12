from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class SystemConfig(db.Model):
    """Store system-wide configuration (Google credentials, email settings)"""
    __tablename__ = 'system_config'

    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text)
    is_encrypted = db.Column(db.Boolean, default=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @staticmethod
    def get(key, default=None):
        config = SystemConfig.query.filter_by(key=key).first()
        return config.value if config else default

    @staticmethod
    def set(key, value):
        config = SystemConfig.query.filter_by(key=key).first()
        if config:
            config.value = value
            config.updated_at = datetime.utcnow()
        else:
            config = SystemConfig(key=key, value=value)
            db.session.add(config)
        db.session.commit()
        return config

class Event(db.Model):
    __tablename__ = 'events'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    date = db.Column(db.String(100))
    time = db.Column(db.String(100))
    location = db.Column(db.String(200))
    google_sheet_id = db.Column(db.String(200))
    google_form_url = db.Column(db.String(500))
    email_header = db.Column(db.Text)
    email_footer = db.Column(db.Text)
    email_content = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)

    # Relationships
    registrations = db.relationship('Registration', backref='event', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'date': self.date,
            'time': self.time,
            'location': self.location,
            'google_sheet_id': self.google_sheet_id,
            'google_form_url': self.google_form_url,
            'email_header': self.email_header,
            'email_footer': self.email_footer,
            'email_content': self.email_content,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'is_active': self.is_active,
            'total_registrations': len(self.registrations),
            'checked_in_count': sum(1 for r in self.registrations if r.checked_in)
        }

class Registration(db.Model):
    __tablename__ = 'registrations'

    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id'), nullable=False)
    unique_id = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(200), nullable=False)
    phone = db.Column(db.String(50))

    # Additional form fields stored as JSON-like string
    additional_data = db.Column(db.Text)

    # QR Code
    qr_code_path = db.Column(db.String(500))

    # Email tracking
    email_sent = db.Column(db.Boolean, default=False)
    email_sent_at = db.Column(db.DateTime)

    # Check-in tracking
    checked_in = db.Column(db.Boolean, default=False)
    checked_in_at = db.Column(db.DateTime)

    # Timestamps
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)
    sheet_row_number = db.Column(db.Integer)

    def to_dict(self):
        return {
            'id': self.id,
            'event_id': self.event_id,
            'unique_id': self.unique_id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'additional_data': self.additional_data,
            'qr_code_path': self.qr_code_path,
            'email_sent': self.email_sent,
            'email_sent_at': self.email_sent_at.isoformat() if self.email_sent_at else None,
            'checked_in': self.checked_in,
            'checked_in_at': self.checked_in_at.isoformat() if self.checked_in_at else None,
            'registered_at': self.registered_at.isoformat() if self.registered_at else None,
            'event_name': self.event.name if self.event else None
        }
