import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Scanner from './components/Scanner';
import RegistrationList from './components/RegistrationList';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <nav className="navbar">
          <div className="nav-container">
            <Link to="/" className="nav-brand">
              <span className="nav-icon">🎫</span>
              Event Check-in System
            </Link>
            <div className="nav-links">
              <Link to="/" className="nav-link">Dashboard</Link>
              <Link to="/registrations" className="nav-link">Registrations</Link>
              <Link to="/scanner" className="nav-link">Scanner</Link>
            </div>
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/registrations" element={<RegistrationList />} />
            <Route path="/scanner" element={<Scanner />} />
          </Routes>
        </main>

        <footer className="footer">
          <p>&copy; 2024 Event Check-in System. All rights reserved.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
