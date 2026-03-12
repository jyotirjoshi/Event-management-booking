/**
 * In-Memory Database Module
 *
 * This is a simple in-memory storage solution for development.
 * For production, replace this with a proper database like MongoDB, PostgreSQL, etc.
 */

class InMemoryDatabase {
  constructor() {
    this.registrations = [];
  }

  // Get all registrations
  getAllRegistrations() {
    return this.registrations;
  }

  // Get registration by ID
  getRegistrationById(id) {
    return this.registrations.find(r => r.id === id);
  }

  // Get registration by email
  getRegistrationByEmail(email) {
    return this.registrations.find(r => r.email === email);
  }

  // Add or update registration
  upsertRegistration(registration) {
    const index = this.registrations.findIndex(r => r.id === registration.id);

    if (index !== -1) {
      this.registrations[index] = { ...this.registrations[index], ...registration };
    } else {
      this.registrations.push(registration);
    }

    return registration;
  }

  // Delete registration
  deleteRegistration(id) {
    const index = this.registrations.findIndex(r => r.id === id);

    if (index !== -1) {
      this.registrations.splice(index, 1);
      return true;
    }

    return false;
  }

  // Update check-in status
  updateCheckInStatus(id, status, timestamp) {
    const registration = this.getRegistrationById(id);

    if (registration) {
      registration.checkedIn = status;
      registration.checkInTime = timestamp;
      return registration;
    }

    return null;
  }

  // Get statistics
  getStats() {
    return {
      total: this.registrations.length,
      checkedIn: this.registrations.filter(r => r.checkedIn).length,
      notCheckedIn: this.registrations.filter(r => !r.checkedIn).length,
      emailsSent: this.registrations.filter(r => r.emailSent).length,
      emailsNotSent: this.registrations.filter(r => !r.emailSent).length,
    };
  }

  // Clear all data (use with caution!)
  clearAll() {
    this.registrations = [];
  }

  // Set all registrations (used for bulk import)
  setRegistrations(registrations) {
    this.registrations = registrations;
  }
}

// Export singleton instance
module.exports = new InMemoryDatabase();
