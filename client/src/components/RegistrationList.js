import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RegistrationList.css';

function RegistrationList() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, checked-in, not-checked-in

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/registrations');
      setRegistrations(response.data.data);
    } catch (error) {
      console.error('Error fetching registrations:', error);
      setMessage({ type: 'error', text: 'Failed to fetch registrations' });
    } finally {
      setLoading(false);
    }
  };

  const handleManualCheckIn = async (identifier) => {
    try {
      const response = await axios.post('/api/checkin/manual', { identifier });

      if (response.data.success) {
        setMessage({
          type: 'success',
          text: response.data.alreadyCheckedIn
            ? 'Attendee was already checked in'
            : 'Successfully checked in attendee'
        });
        await fetchRegistrations();
      }
    } catch (error) {
      console.error('Error checking in:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to check in attendee'
      });
    }
  };

  const handleUndoCheckIn = async (id) => {
    if (!window.confirm('Are you sure you want to undo this check-in?')) {
      return;
    }

    try {
      await axios.delete(`/api/checkin/${id}`);
      setMessage({ type: 'success', text: 'Check-in undone successfully' });
      await fetchRegistrations();
    } catch (error) {
      console.error('Error undoing check-in:', error);
      setMessage({ type: 'error', text: 'Failed to undo check-in' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this registration?')) {
      return;
    }

    try {
      await axios.delete(`/api/registrations/${id}`);
      setMessage({ type: 'success', text: 'Registration deleted successfully' });
      await fetchRegistrations();
    } catch (error) {
      console.error('Error deleting registration:', error);
      setMessage({ type: 'error', text: 'Failed to delete registration' });
    }
  };

  const exportToCSV = async () => {
    try {
      const response = await axios.get('/api/registrations/export/csv', {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `registrations_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      setMessage({ type: 'success', text: 'Export successful' });
    } catch (error) {
      console.error('Error exporting:', error);
      setMessage({ type: 'error', text: 'Failed to export data' });
    }
  };

  // Filter registrations
  const filteredRegistrations = registrations.filter(reg => {
    // Apply search filter
    const matchesSearch =
      !searchTerm ||
      reg.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.email?.toLowerCase().includes(searchTerm.toLowerCase());

    // Apply status filter
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'checked-in' && reg.checkedIn) ||
      (filterStatus === 'not-checked-in' && !reg.checkedIn);

    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading registrations...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>📋 Registrations</h1>
        <button className="btn btn-secondary" onClick={exportToCSV}>
          Export CSV
        </button>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="input search-input"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            className="input filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="checked-in">Checked In</option>
            <option value="not-checked-in">Not Checked In</option>
          </select>

          <button className="btn btn-primary" onClick={fetchRegistrations}>
            Refresh
          </button>
        </div>

        <div className="results-info">
          Showing {filteredRegistrations.length} of {registrations.length} registrations
        </div>

        {filteredRegistrations.length === 0 ? (
          <div className="empty-state">
            <p>No registrations found</p>
            <p className="empty-state-hint">
              Try syncing from Google Sheets or adjusting your filters
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Check-in Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRegistrations.map((reg) => (
                  <tr key={reg.id}>
                    <td>{reg.name || 'N/A'}</td>
                    <td>{reg.email || 'N/A'}</td>
                    <td>
                      {reg.checkedIn ? (
                        <span className="badge badge-success">Checked In</span>
                      ) : (
                        <span className="badge badge-warning">Not Checked In</span>
                      )}
                    </td>
                    <td>
                      {reg.checkInTime
                        ? new Date(reg.checkInTime).toLocaleString()
                        : '-'}
                    </td>
                    <td className="actions">
                      {!reg.checkedIn ? (
                        <button
                          className="btn-small btn-success"
                          onClick={() => handleManualCheckIn(reg.id)}
                        >
                          Check In
                        </button>
                      ) : (
                        <button
                          className="btn-small btn-secondary"
                          onClick={() => handleUndoCheckIn(reg.id)}
                        >
                          Undo
                        </button>
                      )}
                      <button
                        className="btn-small btn-danger"
                        onClick={() => handleDelete(reg.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default RegistrationList;
