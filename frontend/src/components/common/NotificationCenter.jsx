import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notificationService';
import wsService from '../../services/websocketService';
import {
  IoNotificationsOutline, IoCheckmarkDoneOutline, IoTrashOutline,
  IoClose, IoAlertCircleOutline, IoCartOutline, IoMegaphoneOutline,
  IoWarningOutline, IoDocumentTextOutline, IoWalletOutline, IoSettingsOutline
} from 'react-icons/io5';

const TYPE_CONFIG = {
  GRIEVANCE: { icon: <IoDocumentTextOutline />, color: 'text-vc-blue', bg: 'bg-vc-blue/10' },
  BOOKING: { icon: <IoCartOutline />, color: 'text-vc-green', bg: 'bg-vc-green/10' },
  SOS: { icon: <IoWarningOutline />, color: 'text-vc-coral', bg: 'bg-vc-coral/10' },
  ANNOUNCEMENT: { icon: <IoMegaphoneOutline />, color: 'text-vc-purple', bg: 'bg-vc-purple/10' },
  EQUIPMENT: { icon: <IoCartOutline />, color: 'text-vc-green', bg: 'bg-vc-green/10' },
  FINANCE: { icon: <IoWalletOutline />, color: 'text-vc-gold', bg: 'bg-vc-gold/10' },
  SYSTEM: { icon: <IoSettingsOutline />, color: 'text-text-secondary', bg: 'bg-bg-tertiary' },
};

const NotificationCenter = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        notificationService.getAll(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(notifRes.data || []);
      setUnreadCount(countRes.data?.count || 0);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // WebSocket — real-time notifications
  useEffect(() => {
    if (!user?.userId) return;

    wsService.connect(() => {
      wsService.subscribe(`/topic/notifications/${user.userId}`, (data) => {
        setNotifications((prev) => [data, ...prev]);
        setUnreadCount((prev) => prev + 1);
      });
    });

    return () => {
      wsService.unsubscribe(`/topic/notifications/${user.userId}`);
    };
  }, [user?.userId]);

  // Close panel on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteOne(id);
      const removed = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (removed && !removed.read) setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const handleClearAll = async () => {
    try {
      await notificationService.clearAll();
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to clear notifications:', err);
    }
  };

  const getTimeAgo = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Icon */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center justify-center w-9 h-9 rounded-xl transition-all cursor-pointer border-none hover:bg-white/5"
        style={{ background: 'transparent' }}
      >
        <IoNotificationsOutline className="text-xl text-text-secondary" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-vc-coral text-white text-[0.6rem] font-bold flex items-center justify-center animate-scale-in">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className="absolute right-0 top-12 w-[380px] max-h-[480px] rounded-2xl overflow-hidden animate-scale-in z-[200]"
          style={{
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border-glass)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
            <h3 className="text-sm font-bold text-text-primary">Notifications</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-[0.65rem] text-vc-blue hover:text-vc-green transition-colors cursor-pointer bg-transparent border-none flex items-center gap-1"
                >
                  <IoCheckmarkDoneOutline /> Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[0.65rem] text-text-muted hover:text-vc-coral transition-colors cursor-pointer bg-transparent border-none flex items-center gap-1"
                >
                  <IoTrashOutline /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="overflow-y-auto max-h-[400px] no-scrollbar">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <IoNotificationsOutline className="text-4xl text-text-muted mb-2 opacity-30" />
                <p className="text-xs text-text-muted">No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => {
                const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.SYSTEM;
                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 px-4 py-3 transition-all hover:bg-white/3 cursor-pointer group ${
                      !n.read ? 'bg-white/[0.02]' : ''
                    }`}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                    onClick={() => !n.read && handleMarkAsRead(n.id)}
                  >
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-lg ${config.bg} ${config.color} flex items-center justify-center flex-shrink-0 mt-0.5 text-sm`}>
                      {config.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-[0.75rem] font-semibold truncate ${!n.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                          {n.title}
                        </p>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-vc-blue flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                      <p className="text-[0.7rem] text-text-muted line-clamp-2 mt-0.5">{n.message}</p>
                      <p className="text-[0.6rem] text-text-muted mt-1">{getTimeAgo(n.createdAt)}</p>
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-text-muted hover:text-vc-coral hover:bg-vc-coral/10 transition-all cursor-pointer bg-transparent border-none opacity-0 group-hover:opacity-100 flex-shrink-0"
                    >
                      <IoClose className="text-sm" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
