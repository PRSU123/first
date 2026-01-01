import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { IoMenuOutline, IoWarningOutline } from 'react-icons/io5';
import NotificationCenter from './NotificationCenter';

const Navbar = ({ onToggleSidebar, onSosClick }) => {
  const { user } = useAuth();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <header
      className="relative w-full h-14 flex items-center justify-between px-4 md:px-6 z-[90] flex-shrink-0"
      style={{
        background: 'transparent',
        borderBottom: '1px solid var(--color-border-glass)',
      }}
    >
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="md:hidden text-text-primary text-2xl cursor-pointer bg-transparent border-none"
        >
          <IoMenuOutline />
        </button>
        
        <div className="hidden md:flex items-center gap-2">
          <span className="text-xs text-text-muted">VillageConnect</span>
          <span className="text-xs text-text-muted">/</span>
          <span className="text-xs font-semibold text-text-primary">Dashboard</span>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <span className="hidden md:block text-[0.7rem] text-text-secondary">
          {getGreeting()}, <strong className="text-text-primary">{user?.name?.split(' ')[0]} 🙏</strong>
        </span>

        {/* Notification Center */}
        <NotificationCenter />

        {user?.role !== 'AUDITOR' && (
          <button
            onClick={onSosClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-[0.75rem] font-bold cursor-pointer border border-vc-coral/50 tracking-wide sos-pulse"
            style={{
              background: 'rgba(244, 63, 94, 0.2)',
            }}
          >
            <IoWarningOutline className="text-sm text-vc-coral" />
            <span className="text-vc-coral">SOS</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
