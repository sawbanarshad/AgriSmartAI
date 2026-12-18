import React from 'react';

export const AssistantAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="48" height="48" rx="14" fill="#14532D" />
    <circle cx="24" cy="20" r="8" fill="#F5F8F2" />
    <path
      d="M12 40C12 33.4 17.4 29 24 29C30.6 29 36 33.4 36 40"
      fill="#16A34A"
    />
    <path
      d="M24 12C24 8.5 27.5 6 31 6C31 9.5 28 12 24 12Z"
      fill="#EAB308"
    />
    <path
      d="M24 12C24 8.5 20.5 6 17 6C17 9.5 20 12 24 12Z"
      fill="#4ADE80"
    />
    <circle cx="21.5" cy="19.5" r="1.2" fill="#14532D" />
    <circle cx="26.5" cy="19.5" r="1.2" fill="#14532D" />
    <path
      d="M21 22.8C22 24 26 24 27 22.8"
      stroke="#14532D"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const FarmerAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="48" height="48" rx="12" fill="#E7EFE3" />
    <path d="M12 40C12 33.5 17.4 29 24 29C30.6 29 36 33.5 36 40" fill="#92400E" />
    <circle cx="24" cy="21" r="7.5" fill="#FDE68A" />
    <path
      d="M11 16.5C15 14 33 14 37 16.5"
      stroke="#B45309"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M16 15.5C17 10.5 31 10.5 32 15.5H16Z"
      fill="#D97706"
    />
  </svg>
);
