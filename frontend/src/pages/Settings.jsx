import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner
import './Settings.css';

const Settings = () => {
  const { theme, toggleTheme } = useTheme();
  const { currentUser } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [username, setUsername] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [year, setYear] = useState('');
  const [skills, setSkills] = useState(''); // Stored as comma-separated string for now

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (currentUser) {
      setFirstName(currentUser.firstName || '');
      setUsername(currentUser.username || '');
      setUniversity(currentUser.university || '');
      setMajor(currentUser.major || '');
      setYear(currentUser.year || '');
      setSkills(Array.isArray(currentUser.skills) ? currentUser.skills.join(', ') : currentUser.skills || '');
    }
  }, [currentUser]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!currentUser) {
      setError('User not logged in.');
      setLoading(false);
      return;
    }

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        firstName: firstName,
        username: username,
        university: university,
        major: major,
        year: parseInt(year) || null, // Convert year to number
        skills: skills.split(',').map(s => s.trim()).filter(s => s.length > 0), // Convert skills string to array
      });
      setSuccess('Profile updated successfully!');
    } catch (err) {
      console.error("Error updating profile:", err);
      setError('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-page">
      <h1>Settings</h1>

      <div className="setting-section">
        <h2>Theme Settings</h2>
        <div className="setting-item">
          <span>Theme: {theme === 'dark' ? 'Dark' : 'Light'}</span>
          <button onClick={toggleTheme} className="btn-secondary">
            Toggle Theme
          </button>
        </div>
      </div>

      <div className="setting-section">
        <h2>Profile Settings</h2>
        <form onSubmit={handleProfileUpdate} className="profile-settings-form">
          <div className="form-group">
            <label htmlFor="firstName">First Name</label>
            <input
              id="firstName"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="university">University</label>
            <input
              id="university"
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="major">Major</label>
            <input
              id="major"
              type="text"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="year">Year</label>
            <input
              id="year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="skills">Skills (comma-separated)</label>
            <input
              id="skills"
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          {success && <p className="success-message">{success}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <LoadingSpinner size={20} color="white" /> : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Settings;
