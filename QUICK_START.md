# Quick Start Guide

Get your Event Registration & Check-in System up and running in minutes!

## Installation

```bash
# Install all dependencies
npm install
cd client && npm install && cd ..
```

## Configuration

1. **Copy environment file:**
   ```bash
   copy .env.example .env
   ```

2. **Edit `.env` file with your credentials:**
   - Google Sheet ID
   - Service account email and private key
   - Gmail credentials
   - Event details

## Running the App

```bash
# Start both backend and frontend
npm run dev
```

The app will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## First Steps

1. **Dashboard** (http://localhost:3000)
   - Click "Sync Now" to import registrations from Google Sheets
   - Send a test email to verify email configuration

2. **Send Emails**
   - Click "Generate QR Codes" (if not auto-generated)
   - Click "Send Bulk Emails" to send QR codes to all attendees

3. **Scanner** (http://localhost:3000/scanner)
   - Click "Start Scanner" to activate the camera
   - Scan attendee QR codes to check them in

## Features

✅ **Google Sheets Integration** - Sync registrations automatically
✅ **QR Code Generation** - Unique codes for each attendee
✅ **Mass Email System** - Beautiful email templates with embedded QR codes
✅ **Real-time Scanner** - Fast check-in using camera or manual entry
✅ **Admin Dashboard** - Track attendance and manage registrations
✅ **Export Data** - Download registration data as CSV

## Need Help?

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed setup instructions.

## Troubleshooting

**Can't sync from Google Sheets?**
- Verify service account has access to your sheet
- Check Sheet ID in .env file

**Emails not sending?**
- Use Gmail App Password (not regular password)
- Enable 2-Factor Authentication first

**Scanner not working?**
- Allow camera permissions
- Use Chrome or Firefox
- Try manual entry as backup

## Project Structure

```
havkai/
├── server/              # Backend (Node.js + Express)
│   ├── services/       # Google Sheets, Email, QR Code services
│   ├── routes/         # API routes
│   └── index.js        # Server entry point
├── client/             # Frontend (React)
│   ├── src/
│   │   ├── components/ # Dashboard, Scanner, Registration List
│   │   └── App.js      # Main app component
│   └── package.json
├── .env                # Environment variables (create from .env.example)
└── package.json        # Main package file
```

## API Endpoints

- `GET /api/registrations` - Get all registrations
- `POST /api/registrations/sync` - Sync from Google Sheets
- `POST /api/registrations/send-emails` - Send bulk emails
- `POST /api/checkin` - Check in attendee
- `GET /api/registrations/stats` - Get statistics

## Email Template Customization

Edit the email template in:
```
server/services/emailService.js
```

Look for the `generateEmailTemplate()` function.

## Production Deployment

For production use:
1. Use a real database (MongoDB, PostgreSQL)
2. Set `NODE_ENV=production`
3. Use proper hosting (Heroku, Railway, Vercel)
4. Enable HTTPS
5. Add authentication for admin pages

---

Happy event managing! 🎉
