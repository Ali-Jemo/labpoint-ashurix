import React from 'react';

const Logo = ({ size = 50 }) => {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="logo-svg">
      <defs>
        <linearGradient id="shieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1B5E20" />
          <stop offset="100%" stopColor="#2E7D32" />
        </linearGradient>
        <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#FFA000" />
        </linearGradient>
      </defs>
      <path d="M50 10 L20 25 L20 60 Q20 80 50 90 Q80 80 80 60 L80 25 Z" fill="url(#shieldGradient)" stroke="#1A1A1A" strokeWidth="2"/>
      <path d="M50 10 L20 25 L50 35 L80 25 Z" fill="url(#goldGradient)" stroke="#1A1A1A" strokeWidth="1"/>
      <g transform="translate(50, 50) scale(1.2)">
        <text x="-5" y="5" fontFamily="Arial, sans-serif" fontSize="20" fill="url(#goldGradient)" fontWeight="bold" textAnchor="middle">L</text>
      </g>
    </svg>
  );
};

export default Logo;
