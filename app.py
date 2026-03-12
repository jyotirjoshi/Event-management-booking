from flask import Flask, render_template, request, jsonify, send_file
from flask_cors import CORS
from dotenv import load_dotenv
import os

load_dotenv('.env.python')

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///events.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

CORS(app)

# Initialize database with app
from models import db
db.init_app(app)

# Import models after db init
from models import Event, Registration, SystemConfig

# Create database tables
with app.app_context():
    db.create_all()
    print("[OK] Database initialized")

# Import and register blueprints
from routes.events import bp as events_bp
from routes.registrations import bp as registrations_bp
from routes.checkin import bp as checkin_bp
from routes.emails import bp as emails_bp
from routes.settings import bp as settings_bp

app.register_blueprint(events_bp)
app.register_blueprint(registrations_bp)
app.register_blueprint(checkin_bp)
app.register_blueprint(emails_bp)
app.register_blueprint(settings_bp)

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/scanner')
def scanner():
    return render_template('scanner.html')

@app.route('/events')
def events_page():
    return render_template('events.html')

@app.route('/settings')
def settings_page():
    return render_template('settings.html')

@app.route('/health')
def health():
    return jsonify({'status': 'ok', 'message': 'Server is running'}), 200

if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    print("=" * 60)
    print(">> Event Management System Starting...")
    print(f">> Server: http://localhost:{port}")
    print(f">> Settings: http://localhost:{port}/settings")
    print("=" * 60)
    app.run(host='0.0.0.0', port=port, debug=True)
