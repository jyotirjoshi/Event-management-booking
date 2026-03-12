import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [sendingEmails, setSendingEmails] = useState(false);
  const [message, setMessage] = useState(null);
  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/registrations/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setMessage({ type: 'error', text: 'Failed to fetch statistics' });
    } finally {
      setLoading(false);
    }
  };

  const syncFromSheets = async () => {
    try {
      setSyncing(true);
      setMessage(null);
      const response = await axios.post('/api/registrations/sync');
      setMessage({
        type: 'success',
        text: `Successfully synced ${response.data.count} registrations from Google Sheets`
      });
      await fetchStats();
    } catch (error) {
      console.error('Error syncing:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to sync from Google Sheets'
      });
    } finally {
      setSyncing(false);
    }
  };

  const generateQRCodes = async () => {
    try {
      setMessage(null);
      const response = await axios.post('/api/registrations/generate-qrcodes');
      setMessage({
        type: 'success',
        text: `Generated ${response.data.generated} QR codes`
      });
    } catch (error) {
      console.error('Error generating QR codes:', error);
      setMessage({
        type: 'error',
        text: 'Failed to generate QR codes'
      });
    }
  };

  const sendBulkEmails = async () => {
    if (!window.confirm('Are you sure you want to send emails to all registrations?')) {
      return;
    }

    try {
      setSendingEmails(true);
      setMessage(null);
      const response = await axios.post('/api/registrations/send-emails', {});
      setMessage({
        type: 'success',
        text: `Sent ${response.data.results.sent} emails successfully. ${response.data.results.failed} failed.`
      });
      await fetchStats();
    } catch (error) {
      console.error('Error sending emails:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to send emails'
      });
    } finally {
      setSendingEmails(false);
    }
  };

  const sendTestEmail = async () => {
    if (!testEmail) {
      setMessage({ type: 'error', text: 'Please enter an email address' });
      return;
    }

    try {
      setMessage(null);
      await axios.post('/api/registrations/send-test-email', { email: testEmail });
      setMessage({
        type: 'success',
        text: `Test email sent to ${testEmail}`
      });
      setTestEmail('');
    } catch (error) {
      console.error('Error sending test email:', error);
      setMessage({
        type: 'error',
        text: 'Failed to send test email'
      });
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1>Event Management Dashboard</h1>
        <p>Manage your event registrations and check-ins</p>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Registrations</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#48bb78' }}>
              {stats.checkedIn}
            </div>
            <div className="stat-label">Checked In</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#f56565' }}>
              {stats.notCheckedIn}
            </div>
            <div className="stat-label">Not Checked In</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#667eea' }}>
              {stats.emailsSent}
            </div>
            <div className="stat-label">Emails Sent</div>
          </div>
        </div>
      )}

      <div className="action-cards">
        <div className="card">
          <h2>🔄 Sync from Google Sheets</h2>
          <p>Sync the latest registrations from your Google Form responses</p>
          <button
            className="btn btn-primary"
            onClick={syncFromSheets}
            disabled={syncing}
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <div className="card">
          <h2>📧 Send Bulk Emails</h2>
          <p>Send QR code emails to all registrations who haven't received one yet</p>
          <button
            className="btn btn-primary"
            onClick={sendBulkEmails}
            disabled={sendingEmails || !stats || stats.total === 0}
          >
            {sendingEmails ? 'Sending...' : 'Send Bulk Emails'}
          </button>
        </div>

        <div className="card">
          <h2>🎫 Generate QR Codes</h2>
          <p>Generate QR codes for registrations that don't have one</p>
          <button
            className="btn btn-primary"
            onClick={generateQRCodes}
            disabled={!stats || stats.total === 0}
          >
            Generate QR Codes
          </button>
        </div>

        <div className="card">
          <h2>✉️ Send Test Email</h2>
          <p>Send a test email to verify your email configuration</p>
          <div className="test-email-form">
            <input
              type="email"
              className="input"
              placeholder="Enter test email address"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
            <button
              className="btn btn-secondary"
              onClick={sendTestEmail}
              style={{ marginTop: '10px' }}
            >
              Send Test Email
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>📖 Quick Guide</h2>
        <ol className="guide-list">
          <li>
            <strong>Sync from Google Sheets:</strong> Import registrations from your Google Form
          </li>
          <li>
            <strong>Generate QR Codes:</strong> Create unique QR codes for each registration
          </li>
          <li>
            <strong>Send Emails:</strong> Send personalized emails with QR codes to attendees
          </li>
          <li>
            <strong>Scanner:</strong> Use the scanner page to check in attendees at the event
          </li>
        </ol>
      </div>
    </div>
  );
}

export default Dashboard;
