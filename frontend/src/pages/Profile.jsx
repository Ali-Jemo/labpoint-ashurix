import React from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase';
import './Profile.css';

const Profile = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Failed to sign out", error);
      alert("Failed to sign out. Please try again.");
    }
  };

  if (!currentUser) {
    return <div>Loading...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar">
          {currentUser.firstName?.charAt(0).toUpperCase()}
        </div>
        <h2>{currentUser.firstName}</h2>
        <p>@{currentUser.username}</p>
      </div>

      <div className="profile-stats">
        <div className="stat-item">
          <span className="stat-value">{currentUser.reputation}</span>
          <span className="stat-label">Reputation ⭐</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{currentUser.completedTasks}</span>
          <span className="stat-label">Tasks Completed</span>
        </div>
      </div>

      <div className="profile-section">
        <h3>Additional Information</h3>
        <div className="info-item">
          <span>University:</span>
          <span>{currentUser.university || 'N/A'}</span>
        </div>
        <div className="info-item">
          <span>Major:</span>
          <span>{currentUser.major || 'N/A'}</span>
        </div>
        <div className="info-item">
          <span>Year:</span>
          <span>{currentUser.year || 'N/A'}</span>
        </div>
        <div className="info-item">
          <span>Skills:</span>
          <div className="skills-tags">
            {currentUser.skills && currentUser.skills.length > 0 ? (
              currentUser.skills.map((skill, index) => (
                <span key={index} className="skill-tag">{skill}</span>
              ))
            ) : (
              <span>N/A</span>
            )}
          </div>
        </div>
      </div>

      <div className="profile-actions">
        <button onClick={() => navigate('/settings')} className="btn-secondary">
          Settings
        </button>
        <button onClick={handleSignOut} className="btn-secondary">
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default Profile;