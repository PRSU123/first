import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import financeService from '../services/financeService';
import wsService from '../services/websocketService';
import { IoAddCircleOutline, IoDocumentAttachOutline } from 'react-icons/io5';

const STATUS_MAP = {
  PLANNED: { label: 'Planned', class: 'badge-planned' },
  ONGOING: { label: 'Ongoing', class: 'badge-ongoing' },
  COMPLETED: { label: 'Completed', class: 'badge-completed' },
};

const ProjectsPage = () => {
  const { user, isAdmin, isAuditor } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New project form
  const [form, setForm] = useState({ fiscalYear: '', title: '', description: '', allocatedAmount: '', document: null });
  const [creating, setCreating] = useState(false);

  // Update form
  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editSpent, setEditSpent] = useState('');

  useEffect(() => {
    if (!user.villageId) return;
    const fetchProjects = async () => {
      setLoading(true);
      try {
        const res = await financeService.getVillageProjects(user.villageId);
        setProjects(res.data || []);
      } catch (err) {
        console.error('Projects fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [user.villageId]);

  // WebSocket for real-time project updates
  useEffect(() => {
    if (!user.villageId) return;
    wsService.connect(() => {
      wsService.subscribe(`/topic/finance/village/${user.villageId}`, (data) => {
        if (data.allocatedBudget !== undefined) {
          setProjects((prev) => {
            const exists = prev.find(p => p.id === data.id);
            if (exists) {
              return prev.map(p => p.id === data.id ? data : p);
            }
            return [data, ...prev];
          });
        }
      });
    });
    return () => {
      wsService.unsubscribe(`/topic/finance/village/${user.villageId}`);
    };
  }, [user.villageId]);

  // Set default fiscal year
  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const fy = now.getMonth() >= 3 ? `${year}-${(year + 1).toString().slice(2)}` : `${year - 1}-${year.toString().slice(2)}`;
    setForm((prev) => ({ ...prev, fiscalYear: fy }));
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('fiscalYear', form.fiscalYear);
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('allocatedAmount', parseFloat(form.allocatedAmount));
      if (form.document) formData.append('document', form.document);

      const res = await financeService.createProject(formData);
      setProjects((prev) => [res.data, ...prev]);
      setShowForm(false);
      setForm((prev) => ({ ...prev, title: '', description: '', allocatedAmount: '', document: null }));
      toast.success('Project created successfully! 🏗️');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project!');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateProject = async (projectId) => {
    try {
      const res = await financeService.updateProjectStatus(
        projectId,
        editStatus || null,
        editSpent ? parseFloat(editSpent) : null
      );
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.data : p)));
      setEditId(null);
      toast.success('Project updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update project!');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Projects 🏗️
          </h1>
          <p className="text-sm text-text-secondary mt-1">Village development projects</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowForm(!showForm)} className="btn-vc btn-vc-primary">
            <IoAddCircleOutline className="text-lg" />
            New Project
          </button>
        )}
      </div>

      {/* Create Project Form */}
      {showForm && isAdmin && (
        <div className="glass-card mb-6">
          <h3 className="text-base font-bold mb-4">Create New Project</h3>
          <form onSubmit={handleCreateProject} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Financial Year</label>
              <input type="text" value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })} className="input-vc" required />
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Allocated Amount (₹)</label>
              <input type="number" value={form.allocatedAmount} onChange={(e) => setForm({ ...form, allocatedAmount: e.target.value })} placeholder="500000" className="input-vc" required />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Project Title</label>
              <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Village Road Construction" className="input-vc" required />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Project description..." rows={3} className="input-vc resize-y" required />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Document (Optional PDF)</label>
              <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setForm({ ...form, document: e.target.files[0] })} className="input-vc" />
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={creating} className="btn-vc btn-vc-primary">
                {creating ? 'Creating...' : 'Create Project'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-vc btn-vc-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Projects List */}
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card h-36 animate-pulse" />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">🏗️</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Projects Found</h3>
            {isAdmin ? 'Start by clicking "New Project".' : 'No projects have been created yet.'}
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map((p) => (
            <div key={p.id} className="glass-card glass-card-hover">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-base font-bold">{p.title}</h3>
                    <span className={`badge-vc ${STATUS_MAP[p.status]?.class}`}>
                      {STATUS_MAP[p.status]?.label}
                    </span>
                  </div>
                  <p className="text-sm text-text-secondary mb-3">{p.description}</p>

                  {/* Progress */}
                  <div className="mb-2">
                    <div className="flex justify-between text-xs text-text-muted mb-1">
                      <span>Spent: ₹{Number(p.spentAmount || 0).toLocaleString('en-IN')}</span>
                      <span>Allocated: ₹{Number(p.allocatedBudget || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="w-full h-2 rounded-full" style={{ background: 'var(--color-bg-tertiary)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-1000"
                        style={{
                          width: `${Math.min(((p.spentAmount || 0) / (p.allocatedBudget || 1)) * 100, 100)}%`,
                          background: 'linear-gradient(90deg, var(--color-vc-green), var(--color-vc-blue))',
                        }}
                      />
                    </div>
                  </div>

                  {p.documentUrl && (
                    <a href={p.documentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-vc-blue hover:underline">
                      <IoDocumentAttachOutline /> View Document
                    </a>
                  )}
                </div>

                {/* Admin Edit */}
                {isAdmin && !isAuditor && (
                  <div className="flex flex-col gap-2">
                    {editId === p.id ? (
                      <div className="flex flex-col gap-2 min-w-[200px]">
                        <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="select-vc text-xs">
                          <option value="">-- Status --</option>
                          <option value="PLANNED">Planned</option>
                          <option value="ONGOING">Ongoing</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                        <input type="number" value={editSpent} onChange={(e) => setEditSpent(e.target.value)} placeholder="Spent Amount" className="input-vc text-xs" />
                        <div className="flex gap-2">
                          <button onClick={() => handleUpdateProject(p.id)} className="btn-vc btn-vc-primary px-3 py-1.5 text-xs">Save</button>
                          <button onClick={() => setEditId(null)} className="btn-vc btn-vc-ghost px-3 py-1.5 text-xs">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setEditId(p.id); setEditStatus(p.status); setEditSpent(p.spentAmount || ''); }}
                        className="btn-vc btn-vc-ghost px-3 py-1.5 text-xs"
                      >
                        ✏️ Edit
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectsPage;
