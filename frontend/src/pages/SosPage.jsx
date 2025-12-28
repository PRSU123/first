import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import healthService from '../services/healthService';
import wsService from '../services/websocketService';
import { IoWarningOutline, IoTimeOutline, IoCheckmarkCircleOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';

const EMERGENCY_ICONS = {
  FIRE: { icon: '🔥', label: 'Fire', color: 'text-orange-500' },
  MEDICAL: { icon: '🏥', label: 'Medical', color: 'text-red-400' },
  CRIME: { icon: '🚨', label: 'Crime', color: 'text-blue-400' },
  ANIMAL: { icon: '🐍', label: 'Animal', color: 'text-yellow-400' },
  GENERAL: { icon: '⚠️', label: 'General', color: 'text-gray-400' },
};

const SosPage = () => {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');

  const fetchAlerts = async () => {
    if (!user.villageId) return;
    setLoading(true);
    try {
      const res = await healthService.getVillageEmergencies(user.villageId);
      setAlerts(res.data || []);
    } catch (err) {
      console.error('SOS fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, [user.villageId]);

  // WebSocket — live SOS alerts
  useEffect(() => {
    if (!user.villageId) return;
    wsService.connect(() => {
      wsService.subscribe(`/topic/village-${user.villageId}`, (data) => {
        if (typeof data === 'string' && data.startsWith('URGENT:')) {
          toast.error(`🚨 ${data}`);
        }
        fetchAlerts(); // Refresh the list
      });
    });
    return () => {
      wsService.unsubscribe(`/topic/village-${user.villageId}`);
    };
  }, [user.villageId]);

  const handleResolve = async (id) => {
    try {
      await healthService.resolveAlert(id);
      toast.success('Alert marked as resolved ✅');
      fetchAlerts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resolve alert!');
    }
  };

  const getTimeAgo = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const activeAlerts = alerts.filter(a => !a.resolved);
  const resolvedAlerts = alerts.filter(a => a.resolved);
  const displayAlerts = activeTab === 'active' ? activeAlerts : resolvedAlerts;

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
          SOS Emergency Alerts 🚨
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Village emergency alerts — monitored in real-time
        </p>
      </div>

      {/* Info Banner */}
      <div
        className="rounded-2xl p-5 mb-6 flex items-start gap-3"
        style={{
          background: 'linear-gradient(135deg, rgba(244,63,94,0.1), rgba(244,63,94,0.05))',
          border: '1px solid rgba(244,63,94,0.2)',
        }}
      >
        <IoWarningOutline className="text-2xl text-vc-coral flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-bold text-vc-coral mb-1">Live SOS Monitoring</h3>
          <p className="text-xs text-text-secondary leading-relaxed">
            You will receive real-time alerts here. Press the red SOS button in the navbar to send an emergency alert.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('active')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border
            ${activeTab === 'active'
              ? 'border-vc-coral bg-vc-coral/10 text-vc-coral'
              : 'border-border-glass bg-bg-secondary text-text-secondary hover:text-text-primary'
            }`}
        >
          <IoWarningOutline /> Active ({activeAlerts.length})
        </button>
        <button
          onClick={() => setActiveTab('resolved')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border
            ${activeTab === 'resolved'
              ? 'border-vc-green bg-vc-green/10 text-vc-green'
              : 'border-border-glass bg-bg-secondary text-text-secondary hover:text-text-primary'
            }`}
        >
          <IoCheckmarkCircleOutline /> Resolved ({resolvedAlerts.length})
        </button>
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card h-24 animate-pulse" />)}
        </div>
      ) : displayAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">{activeTab === 'active' ? '🛡️' : '✅'}</div>
          <h3 className="text-lg font-semibold text-text-secondary">
            {activeTab === 'active' ? 'No Active Emergencies' : 'No Resolved Alerts'}
          </h3>
          <p className="text-sm text-text-muted mt-1">
            {activeTab === 'active' ? 'Everything is safe! No active SOS alerts.' : 'Resolved alerts will appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {displayAlerts.map((alert, idx) => {
            const typeInfo = EMERGENCY_ICONS[alert.emergencyType] || EMERGENCY_ICONS.GENERAL;

            return (
              <div
                key={alert.id || idx}
                className={`glass-card glass-card-hover ${alert.resolved ? 'opacity-70' : ''}`}
                style={!alert.resolved && idx === 0 ? { borderLeft: '4px solid var(--color-vc-coral)' } : alert.resolved ? { borderLeft: '4px solid var(--color-vc-green)' } : {}}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${alert.resolved ? 'stat-icon-green' : 'stat-icon-coral'}`}>
                    {alert.resolved ? '✅' : typeInfo.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className={`badge-vc ${alert.resolved ? 'badge-completed' : 'badge-escalated'}`}>
                        {alert.resolved ? '✅ Resolved' : typeInfo.label}
                      </span>
                      {!alert.resolved && idx === 0 && (
                        <span className="text-xs text-vc-coral font-bold animate-pulse">● LATEST</span>
                      )}
                    </div>

                    {alert.description && (
                      <p className="text-sm text-text-primary mb-2">{alert.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
                      {alert.location && <span>📍 {alert.location}</span>}
                      <span className="flex items-center gap-1">
                        <IoTimeOutline /> {getTimeAgo(alert.sentAt)}
                      </span>
                      {alert.sender && <span>👤 {alert.sender.name}</span>}
                      {alert.resolved && alert.resolvedBy && (
                        <span className="text-vc-green">Resolved by: {alert.resolvedBy.name}</span>
                      )}
                    </div>
                  </div>

                  {/* Resolve Button (Admin only, Active alerts only) */}
                  {isAdmin && !alert.resolved && (
                    <button
                      onClick={() => handleResolve(alert.id)}
                      className="btn-vc btn-vc-primary px-3 py-2 text-xs flex-shrink-0"
                    >
                      ✅ Resolve
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SosPage;
