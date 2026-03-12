# Complete Setup Guide

This guide will walk you through setting up the Event Registration & Check-in System from scratch.

## Prerequisites

Before you begin, make sure you have:

- ✅ Node.js (v14 or higher) - [Download](https://nodejs.org/)
- ✅ A Google account
- ✅ A Gmail account for sending emails
- ✅ Basic knowledge of command line

## Step 1: Google Cloud Platform Setup

### 1.1 Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a Project" → "New Project"
3. Name your project (e.g., "Event Check-in System")
4. Click "Create"

### 1.2 Enable Google Sheets API

1. In your project, go to "APIs & Services" → "Library"
2. Search for "Google Sheets API"
3. Click on it and click "Enable"

### 1.3 Create Service Account

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "Service Account"
3. Fill in the details:
   - Service account name: `event-checkin-service`
   - Service account ID: (auto-generated)
   - Click "Create and Continue"
4. Skip the optional fields and click "Done"

### 1.4 Generate Service Account Key

1. Click on the service account you just created
2. Go to the "Keys" tab
3. Click "Add Key" → "Create new key"
4. Choose "JSON" format
5. Click "Create" - a JSON file will download
6. **Keep this file safe!** You'll need it later

### 1.5 Extract Credentials

Open the downloaded JSON file and note these values:
- `client_email` - This is your service account email
- `private_key` - This is your private key (includes `-----BEGIN PRIVATE KEY-----`)

## Step 2: Google Sheets Setup

### 2.1 Create Your Registration Sheet

1. Create a new Google Sheet or use an existing one from Google Forms
2. Make sure the first row contains column headers like:
   - Timestamp
   - Name
   - Email
   - Phone
   - (Any other custom fields)

### 2.2 Share Sheet with Service Account

1. Click the "Share" button on your Google Sheet
2. Paste the service account email (from Step 1.5)
3. Give it "Editor" access
4. Uncheck "Notify people"
5. Click "Share"

### 2.3 Get Sheet ID

The Sheet ID is in the URL of your Google Sheet:
```
https://docs.google.com/spreadsheets/d/SHEET_ID_HERE/edit
```
Copy the `SHEET_ID_HERE` part.

## Step 3: Gmail Setup for Sending Emails

### 3.1 Enable 2-Factor Authentication

1. Go to your [Google Account](https://myaccount.google.com/)
2. Navigate to "Security"
3. Enable "2-Step Verification" if not already enabled

### 3.2 Generate App Password

1. In Google Account Security settings
2. Find "App passwords" (under 2-Step Verification)
3. Select app: "Mail"
4. Select device: "Other (Custom name)"
5. Name it: "Event Check-in System"
6. Click "Generate"
7. **Copy the 16-character password** - you'll need this

## Step 4: Install the Application

### 4.1 Install Dependencies

Open your terminal and navigate to the project directory:

```bash
cd havkai

# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 4.2 Configure Environment Variables

1. Copy the example environment file:
```bash
copy .env.example .env
```

2. Open `.env` file and fill in your details:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Google Sheets API Configuration
GOOGLE_SHEET_ID=your_sheet_id_from_step_2.3
GOOGLE_SERVICE_ACCOUNT_EMAIL=your_service_account_email_from_step_1.5
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour_private_key_here\n-----END PRIVATE KEY-----\n"

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASSWORD=your_app_password_from_step_3.2
EMAIL_FROM=your_gmail@gmail.com

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Event Configuration
EVENT_NAME=Your Event Name
EVENT_DATE=2024-12-31
EVENT_LOCATION=Your Event Location
```

**Important Notes:**
- For `GOOGLE_PRIVATE_KEY`: Keep the quotes and the `\n` characters. Copy the entire private_key value from the JSON file.
- For `EMAIL_PASSWORD`: Use the 16-character app password (no spaces)

## Step 5: Run the Application

### 5.1 Start Both Backend and Frontend

```bash
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend app on http://localhost:3000

### 5.2 Or Run Separately

**Terminal 1 - Backend:**
```bash
npm run server
```

**Terminal 2 - Frontend:**
```bash
npm run client
```

## Step 6: Using the Application

### 6.1 Access the Dashboard

1. Open your browser and go to http://localhost:3000
2. You should see the dashboard

### 6.2 Sync Registrations

1. Click "Sync Now" to fetch registrations from Google Sheets
2. Wait for the sync to complete

### 6.3 Send Test Email

1. On the dashboard, find "Send Test Email"
2. Enter your email address
3. Click "Send Test Email"
4. Check your inbox for the test email with QR code

### 6.4 Send Bulk Emails

1. After syncing registrations, click "Send Bulk Emails"
2. Confirm the action
3. Emails will be sent to all registrations with personalized QR codes

### 6.5 Check-in Attendees

1. Go to the "Scanner" page
2. Click "Start Scanner"
3. Allow camera access
4. Point the camera at an attendee's QR code
5. The system will automatically check them in

## Troubleshooting

### Issue: "Failed to sync from Google Sheets"

**Solutions:**
- Verify the Sheet ID is correct
- Ensure the service account email has edit access to the sheet
- Check that the private key is properly formatted in .env

### Issue: "Failed to send email"

**Solutions:**
- Verify your Gmail app password is correct
- Ensure 2-Factor Authentication is enabled
- Check that EMAIL_USER and EMAIL_FROM match your Gmail address
- Try generating a new app password

### Issue: "Scanner not working"

**Solutions:**
- Ensure you're using HTTPS (or localhost)
- Grant camera permissions in browser
- Try a different browser (Chrome works best)
- Check if another app is using the camera

### Issue: "Cannot find module" errors

**Solutions:**
```bash
# Reinstall dependencies
npm install
cd client
npm install
cd ..
```

## Production Deployment

### Using a Database (Recommended)

For production, replace the in-memory storage with a database:
- MongoDB
- PostgreSQL
- MySQL

### Hosting Options

**Backend:**
- Heroku
- Railway
- Render
- DigitalOcean

**Frontend:**
- Vercel
- Netlify
- GitHub Pages (with static build)

### Environment Variables for Production

Update these in your production environment:
- Set `NODE_ENV=production`
- Update `FRONTEND_URL` to your production domain
- Use proper SSL certificates
- Consider using a dedicated email service (SendGrid, AWS SES)

## Security Considerations

1. **Never commit `.env` file** - It's already in .gitignore
2. **Keep service account credentials secure**
3. **Use environment variables** in production hosting
4. **Enable rate limiting** for API endpoints
5. **Use HTTPS** in production
6. **Implement authentication** for admin dashboard

## Next Steps

- Customize the email template in `server/services/emailService.js`
- Add custom fields to match your Google Form
- Style the frontend to match your event branding
- Add authentication for admin pages
- Implement a proper database

## Support

If you encounter any issues:
1. Check the console logs for errors
2. Verify all environment variables are set correctly
3. Ensure all services (Google Sheets API, Gmail) are properly configured
4. Check the README.md for additional information

## License

MIT License - Feel free to modify and use for your events!
