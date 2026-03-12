import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import './Scanner.css';

function Scanner() {
  const [scanning, setScanning] = useState(false);
  const [scanner, setScanner] = useState(null);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);

  useEffect(() => {
    return () => {
      // Cleanup scanner on unmount
      if (scanner) {
        scanner.clear().catch(error => console.error('Error clearing scanner:', error));
      }
    };
  }, [scanner]);

  const startScanner = () => {
    setScanning(true);
    setMessage(null);
    setResult(null);

    const html5QrcodeScanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
      },
      false
    );

    html5QrcodeScanner.render(onScanSuccess, onScanError);
    setScanner(html5QrcodeScanner);
  };

  const stopScanner = () => {
    if (scanner) {
      scanner.clear().catch(error => console.error('Error clearing scanner:', error));
      setScanner(null);
    }
    setScanning(false);
  };

  const onScanSuccess = async (decodedText, decodedResult) => {
    console.log('QR Code scanned:', decodedText);

    // Stop scanning temporarily
    if (scanner) {
      scanner.pause(true);
    }

    try {
      // Send check-in request
      const response = await axios.post('/api/checkin', {
        qrData: decodedText
      });

      if (response.data.success) {
        const checkInData = response.data.data;

        setResult({
          success: true,
          name: checkInData.name,
          email: checkInData.email,
          checkInTime: checkInData.checkInTime,
          alreadyCheckedIn: response.data.alreadyCheckedIn
        });

        // Add to recent check-ins
        setRecentCheckIns(prev => [
          {
            ...checkInData,
            timestamp: new Date().toISOString()
          },
          ...prev.slice(0, 9) // Keep last 10
        ]);

        setMessage({
          type: response.data.alreadyCheckedIn ? 'info' : 'success',
          text: response.data.message
        });

        // Auto-clear result after 5 seconds and resume scanning
        setTimeout(() => {
          setResult(null);
          setMessage(null);
          if (scanner) {
            scanner.resume();
          }
        }, 5000);
      }
    } catch (error) {
      console.error('Check-in error:', error);
      setResult({
        success: false,
        error: error.response?.data?.error || 'Check-in failed'
      });

      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Check-in failed'
      });

      // Resume scanning after error
      setTimeout(() => {
        setResult(null);
        setMessage(null);
        if (scanner) {
          scanner.resume();
        }
      }, 3000);
    }
  };

  const onScanError = (errorMessage) => {
    // Ignore scan errors (they happen frequently while scanning)
    // console.log('Scan error:', errorMessage);
  };

  const handleManualEntry = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const identifier = formData.get('identifier');

    if (!identifier) {
      setMessage({ type: 'error', text: 'Please enter an email or ID' });
      return;
    }

    try {
      const response = await axios.post('/api/checkin/manual', { identifier });

      if (response.data.success) {
        setResult({
          success: true,
          name: response.data.data.name,
          email: response.data.data.email,
          checkInTime: response.data.data.checkInTime,
          alreadyCheckedIn: response.data.alreadyCheckedIn
        });

        setMessage({
          type: response.data.alreadyCheckedIn ? 'info' : 'success',
          text: response.data.message
        });

        // Add to recent check-ins
        setRecentCheckIns(prev => [
          {
            ...response.data.data,
            timestamp: new Date().toISOString()
          },
          ...prev.slice(0, 9)
        ]);

        // Clear form
        e.target.reset();

        // Auto-clear result after 5 seconds
        setTimeout(() => {
          setResult(null);
          setMessage(null);
        }, 5000);
      }
    } catch (error) {
      console.error('Manual check-in error:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Check-in failed'
      });
    }
  };

  return (
    <div className="container">
      <div className="scanner-header">
        <h1>📷 QR Code Scanner</h1>
        <p>Scan attendee QR codes for quick check-in</p>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="scanner-container">
        <div className="scanner-card card">
          <h2>Camera Scanner</h2>

          {!scanning ? (
            <div className="scanner-start">
              <p>Click the button below to start the QR code scanner</p>
              <button className="btn btn-primary btn-large" onClick={startScanner}>
                Start Scanner
              </button>
            </div>
          ) : (
            <>
              <div id="qr-reader"></div>
              <button className="btn btn-danger" onClick={stopScanner}>
                Stop Scanner
              </button>
            </>
          )}

          {result && (
            <div className={`scan-result ${result.success ? 'success' : 'error'}`}>
              {result.success ? (
                <>
                  <div className="result-icon">
                    {result.alreadyCheckedIn ? '⚠️' : '✅'}
                  </div>
                  <h3>{result.alreadyCheckedIn ? 'Already Checked In' : 'Check-in Successful!'}</h3>
                  <div className="result-details">
                    <p><strong>Name:</strong> {result.name}</p>
                    <p><strong>Email:</strong> {result.email}</p>
                    <p><strong>Time:</strong> {new Date(result.checkInTime).toLocaleString()}</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="result-icon">❌</div>
                  <h3>Check-in Failed</h3>
                  <p>{result.error}</p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="manual-entry-card card">
          <h2>Manual Entry</h2>
          <p>Can't scan? Enter email or registration ID manually</p>

          <form onSubmit={handleManualEntry}>
            <input
              type="text"
              name="identifier"
              className="input"
              placeholder="Enter email or registration ID"
            />
            <button type="submit" className="btn btn-primary">
              Check In
            </button>
          </form>
        </div>
      </div>

      {recentCheckIns.length > 0 && (
        <div className="card recent-checkins">
          <h2>Recent Check-ins</h2>
          <div className="checkin-list">
            {recentCheckIns.map((checkIn, index) => (
              <div key={index} className="checkin-item">
                <div className="checkin-info">
                  <strong>{checkIn.name}</strong>
                  <span className="checkin-email">{checkIn.email}</span>
                </div>
                <div className="checkin-time">
                  {new Date(checkIn.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Scanner;
