import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import announcementService from '../services/announcementService';
import wsService from '../services/websocketService';
import {
  IoMegaphoneOutline, IoAddCircleOutline, IoTimeOutline,
  IoPersonOutline, IoAlertCircleOutline
} from 'react-icons/io5';

const PRIORITY_CONFIG = {
  NORMAL: { color: 'border-vc-blue', bg: 'bg-vc-blue/10', text: 'text-vc-blue', label: 'Normal' },
  IMPORTANT: { color: 'border-vc-gold', bg: 'bg-vc-gold/10', text: 'text-vc-gold', label: 'Important' },
  URGENT: { color: 'border-vc-coral', bg: 'bg-vc-coral/10', text: 'text-vc-coral', label: '🚨 Urgent' },
};

const AnnouncementsPage = () => {
  const { user, isAdmin, isAuditor } = useAuth();
  const toast = useToast();

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', priority: 'NORMAL' });

  const canCreate = isAdmin || isAuditor;

  const fetchAnnouncements = async () => {
    if (!user.villageId) return;
    setLoading(true);
    try {
      const res = await announcementService.getByVillage(user.villageId);
      setAnnouncements(res.data || []);
    } catch (err) {
      console.error('Announcement fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnnouncements(); }, [user.villageId]);

  // WebSocket — real-time announcements
  useEffect(() => {
    if (!user.villageId) return;
    wsService.connect(() => {
      wsService.subscribe(`/topic/announcements/village/${user.villageId}`, (data) => {
        setAnnouncements((prev) => {
          const exists = prev.find(a => a.id === data.id);
          if (exists) return prev;
          return [data, ...prev];
        });
        toast.info(`📢 New Announcement: ${data.title}`);
      });
    });
    return () => {
      wsService.unsubscribe(`/topic/announcements/village/${user.villageId}`);
    };
  }, [user.villageId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      toast.warning('Please fill all fields!');
      return;
    }
    setCreating(true);
    try {
      await announcementService.create(form);
      setShowForm(false);
      setForm({ title: '', message: '', priority: 'NORMAL' });
      toast.success('Announcement published! 📢');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create announcement!');
    } finally {
      setCreating(false);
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
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Announcements 📢
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {canCreate ? 'Create and manage village announcements' : 'Stay updated with village announcements'}
          </p>
        </div>
        {canCreate && (
          <button onClick={() => setShowForm(!showForm)} className="btn-vc btn-vc-primary">
            <IoAddCircleOutline className="text-lg" />
            New Announcement
          </button>
        )}
      </div>

      {/* Create Form */}
      {showForm && canCreate && (
        <div className="glass-card mb-6">
          <h3 className="text-base font-bold mb-4">Create Announcement</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Title *</label>
              <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Announcement title..." className="input-vc" required />
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Message *</label>
              <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Details of the announcement..." rows={3} className="input-vc resize-y" required />
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Priority</label>
              <div className="flex gap-2">
                {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm({ ...form, priority: key })}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border
                      ${form.priority === key
                        ? `${config.color} ${config.bg} ${config.text}`
                        : 'border-border-glass bg-bg-secondary text-text-secondary hover:text-text-primary'
                      }`}
                  >
                    {config.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={creating} className="btn-vc btn-vc-primary">
                {creating ? 'Publishing...' : 'Publish Announcement'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-vc btn-vc-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Announcements List */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card h-24 animate-pulse" />)}
        </div>
      ) : announcements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">📢</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Announcements Yet</h3>
          <p className="text-sm text-text-muted mt-1">
            {canCreate ? 'Create the first announcement for your village.' : 'Check back later for updates.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {announcements.map((a, idx) => {
            const config = PRIORITY_CONFIG[a.priority] || PRIORITY_CONFIG.NORMAL;
            return (
              <div
                key={a.id}
                className="glass-card glass-card-hover"
                style={{ borderLeft: `4px solid var(--color-${a.priority === 'URGENT' ? 'vc-coral' : a.priority === 'IMPORTANT' ? 'vc-gold' : 'vc-blue'})` }}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl ${config.bg} ${config.text} flex items-center justify-center flex-shrink-0 text-lg`}>
                    {a.priority === 'URGENT' ? <IoAlertCircleOutline /> : <IoMegaphoneOutline />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-sm font-bold">{a.title}</h3>
                      {a.priority !== 'NORMAL' && (
                        <span className={`badge-vc ${a.priority === 'URGENT' ? 'badge-escalated' : 'badge-pending'}`}>
                          {config.label}
                        </span>
                      )}
                      {idx === 0 && (
                        <span className="text-xs text-vc-green font-bold">● NEW</span>
                      )}
                    </div>
                    <p className="text-sm text-text-secondary mb-2">{a.message}</p>
                    <div className="flex items-center gap-4 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <IoPersonOutline /> {a.createdByName} ({a.createdByRole})
                      </span>
                      <span className="flex items-center gap-1">
                        <IoTimeOutline /> {getTimeAgo(a.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AnnouncementsPage;
