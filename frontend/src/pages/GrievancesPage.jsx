import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import grievanceService from '../services/grievanceService';
import wsService from '../services/websocketService';
import {
  IoAddCircleOutline, IoTimeOutline, IoCheckmarkCircleOutline,
  IoAlertCircleOutline, IoRefreshOutline, IoImageOutline, IoPersonOutline
} from 'react-icons/io5';

const STATUS_MAP = {
  PENDING: { label: 'Pending', class: 'badge-pending', icon: <IoTimeOutline /> },
  IN_PROGRESS: { label: 'In Progress', class: 'badge-in-progress', icon: <IoRefreshOutline /> },
  RESOLVED: { label: 'Resolved', class: 'badge-resolved', icon: <IoCheckmarkCircleOutline /> },
  REOPENED: { label: 'Reopened', class: 'badge-reopened', icon: <IoAlertCircleOutline /> },
};

const CATEGORY_LABELS = {
  INFRASTRUCTURE: '🏗️ Infrastructure',
  WATER: '💧 Water',
  ELECTRICITY: '⚡ Electricity',
  AGRICULTURE: '🌾 Agriculture',
  OTHERS: '📋 Others',
  ROAD: '🛣️ Road',
  POWER: '⚡ Power',
  OTHER: '📋 Other',
};

const GrievancesPage = () => {
  const { user, isAdmin, isAuditor } = useAuth();
  const toast = useToast();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const fetchGrievances = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (isAdmin || isAuditor) {
        res = await grievanceService.getByVillage(user.villageId);
      } else {
        res = await grievanceService.getMy();
      }
      setGrievances(res.data || []);
    } catch (err) {
      console.error('Failed to fetch grievances:', err);
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, isAuditor]);

  useEffect(() => {
    fetchGrievances();
  }, [fetchGrievances]);

  // WebSocket — live updates
  useEffect(() => {
    wsService.connect(() => {
      // Subscribe to user-specific updates
      if (user.phone) {
        wsService.subscribe(`/topic/grievances/user/${user.phone}`, (data) => {
          toast.info(`Grievance #${data.id} status changed to: ${data.status}`);
          setGrievances((prev) =>
            prev.map((g) => (g.id === data.id ? data : g))
          );
        });
      }
      // Subscribe to village-level updates (for admin)
      if (user.villageId && isAdmin) {
        wsService.subscribe(`/topic/grievances/village/${user.villageId}`, (data) => {
          setGrievances((prev) => {
            const exists = prev.find((g) => g.id === data.id);
            if (exists) return prev.map((g) => (g.id === data.id ? data : g));
            return [data, ...prev];
          });
        });
      }
    });

    return () => {
      wsService.unsubscribe(`/topic/grievances/user/${user.phone}`);
      if (user.villageId) wsService.unsubscribe(`/topic/grievances/village/${user.villageId}`);
    };
  }, [user, isAdmin]);

  // Admin actions
  const handleStatusUpdate = async (id, newStatus) => {
    try {
      const res = await grievanceService.updateStatus(id, newStatus);
      setGrievances((prev) => prev.map((g) => (g.id === id ? res.data : g)));
      toast.success(`Status updated to: ${newStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed!');
    }
  };

  const handleReopen = async (id) => {
    try {
      const res = await grievanceService.reopen(id);
      setGrievances((prev) => prev.map((g) => (g.id === id ? res.data : g)));
      toast.success('Grievance reopened!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reopen!');
    }
  };

  // Filter
  const filteredGrievances = filter === 'ALL'
    ? grievances
    : grievances.filter((g) => g.status === filter);

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            {isAdmin ? 'Village Grievances' : isAuditor ? 'Grievances (Read-Only)' : 'My Grievances'}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {isAdmin ? 'Manage grievances for your village' : 'Grievances you have reported'}
          </p>
        </div>
        {!isAdmin && !isAuditor && (
          <Link to="/grievances/new" className="btn-vc btn-vc-primary">
            <IoAddCircleOutline className="text-lg" />
            Report Grievance
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {['ALL', 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'REOPENED'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border
              ${filter === f
                ? 'border-vc-green bg-vc-green/10 text-vc-green'
                : 'border-border-glass bg-bg-secondary text-text-secondary hover:text-text-primary'
              }`}
          >
            {f === 'ALL' ? 'All' : STATUS_MAP[f]?.label || f}
            {f !== 'ALL' && (
              <span className="ml-1.5 text-text-muted">
                ({grievances.filter((g) => g.status === f).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card h-32 animate-pulse" />
          ))}
        </div>
      ) : filteredGrievances.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">📭</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Grievances Found</h3>
          <p className="text-sm text-text-muted mt-1 max-w-sm">
            {isAdmin ? 'No grievances have been reported in the village.' : 'You haven\'t reported any grievances yet.'}
          </p>
        </div>
      ) : (
        /* Grievance Cards */
        <div className="grid gap-4">
          {filteredGrievances.map((g) => (
            <div key={g.id} className="glass-card glass-card-hover">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                {/* Left — Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-lg">{CATEGORY_LABELS[g.category]?.split(' ')[0] || '📋'}</span>
                    <h3 className="text-base font-bold truncate">{g.title}</h3>
                    <span className={`badge-vc ${STATUS_MAP[g.status]?.class}`}>
                      {STATUS_MAP[g.status]?.icon}
                      {STATUS_MAP[g.status]?.label}
                    </span>
                    {g.escalated && (
                      <span className="badge-vc badge-escalated">🚨 ESCALATED</span>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary line-clamp-2 mb-2">{g.description}</p>
                  <div className="flex items-center gap-4 text-xs text-text-muted">
                    {(isAdmin || isAuditor) && (
                      <span className="flex items-center gap-1">
                        <IoPersonOutline /> {g.userName} ({g.userPhone})
                      </span>
                    )}
                    <span>{new Date(g.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>

                {/* Right — Photo + Actions */}
                <div className="flex flex-col items-end gap-3">
                  {g.photoUrl && (
                    <a href={g.photoUrl} target="_blank" rel="noopener noreferrer">
                      <img
                        src={g.photoUrl}
                        alt="Grievance photo"
                        className="w-20 h-20 rounded-xl object-cover border border-border-glass"
                      />
                    </a>
                  )}

                  {/* Admin Actions */}
                  {isAdmin && g.status !== 'RESOLVED' && (
                    <div className="flex gap-2">
                      {(g.status === 'PENDING' || g.status === 'REOPENED') && (
                        <button
                          onClick={() => handleStatusUpdate(g.id, 'IN_PROGRESS')}
                          className="btn-vc btn-vc-blue px-3 py-1.5 text-xs"
                        >
                          In Progress
                        </button>
                      )}
                      {(g.status === 'PENDING' || g.status === 'IN_PROGRESS' || g.status === 'REOPENED') && (
                        <button
                          onClick={() => handleStatusUpdate(g.id, 'RESOLVED')}
                          className="btn-vc btn-vc-primary px-3 py-1.5 text-xs"
                        >
                          Resolve ✅
                        </button>
                      )}
                    </div>
                  )}

                  {/* User Reopen */}
                  {!isAdmin && !isAuditor && g.status === 'RESOLVED' && g.userId === user.userId && (
                    <button
                      onClick={() => handleReopen(g.id)}
                      className="btn-vc btn-vc-gold px-3 py-1.5 text-xs"
                    >
                      Reopen 🔄
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GrievancesPage;
