# Event Registration & Check-in System

A full-stack web application for managing event registrations with Google Sheets integration, QR code generation, and automated email notifications.

## Features

- 📊 **Google Sheets Integration** - Sync registration data from Google Forms
- 📧 **Mass Email System** - Send personalized emails with QR codes
- 🎫 **QR Code Generation** - Unique QR codes for each attendee
- 📱 **Mobile-friendly Scanner** - Real-time check-in scanning
- 📈 **Admin Dashboard** - Manage registrations and track attendance
- ✅ **Check-in Status** - Track who has checked in

## Tech Stack

### Backend
- Node.js + Express
- Google Sheets API
- Nodemailer (Email service)
- QRCode library

### Frontend
- React
- React Router
- HTML5 QR Code Scanner
- Axios

## Setup Instructions

### 1. Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Google Cloud Platform account
- Gmail account (for sending emails)

### 2. Google Sheets Setup

1. Create a Google Cloud Project
2. Enable Google Sheets API
3. Create a Service Account
4. Download the JSON credentials
5. Share your Google Sheet with the service account email
6. Copy your Google Sheet ID from the URL

### 3. Gmail Setup (for sending emails)

1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account → Security → App Passwords
   - Generate password for "Mail"
   - Use this password in your .env file

### 4. Installation

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 5. Configuration

1. Copy `.env.example` to `.env`
2. Fill in your configuration:
   - Google Sheet ID
   - Service account credentials
   - Email credentials
   - Event details

### 6. Running the Application

```bash
# Run both backend and frontend
npm run dev

# Or run separately:
# Backend (http://localhost:5000)
npm run server

# Frontend (http://localhost:3000)
npm run client
```

## Usage

### Admin Dashboard
- View all registrations
- Send mass emails with QR codes
- Export data
- Track check-in status

### Check-in Scanner
- Scan QR codes to check in attendees
- View attendee details
- Mark attendance in real-time

## API Endpoints

- `GET /api/registrations` - Get all registrations
- `POST /api/registrations/sync` - Sync from Google Sheets
- `POST /api/registrations/send-emails` - Send mass emails
- `POST /api/checkin` - Check in an attendee
- `GET /api/checkin/:id` - Get check-in status

## Google Sheet Format

Your Google Sheet should have the following columns:
- Timestamp
- Name
- Email
- Phone (optional)
- Additional custom fields

## Email Template

Customize your email template in `server/services/emailService.js`

## License

MIT
