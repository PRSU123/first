import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import financeService from '../services/financeService';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import wsService from '../services/websocketService';
import { IoWalletOutline, IoAddCircleOutline } from 'react-icons/io5';

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

const BudgetPage = () => {
  const { user, isAdmin, isAuditor } = useAuth();
  const toast = useToast();

  const [budget, setBudget] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fiscalYear, setFiscalYear] = useState('');
  const [showCreateBudget, setShowCreateBudget] = useState(false);
  const [newBudgetAmount, setNewBudgetAmount] = useState('');
  const [creating, setCreating] = useState(false);

  // Calculate current fiscal year
  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const fy = now.getMonth() >= 3
      ? `${year}-${(year + 1).toString().slice(2)}`
      : `${year - 1}-${year.toString().slice(2)}`;
    setFiscalYear(fy);
  }, []);

  // Fetch data
  useEffect(() => {
    if (!fiscalYear || !user.villageId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [budgetRes, projectsRes] = await Promise.all([
          financeService.getVillageBudget(user.villageId, fiscalYear).catch(() => ({ data: null })),
          financeService.getVillageProjects(user.villageId).catch(() => ({ data: [] })),
        ]);
        setBudget(budgetRes.data);
        setProjects(projectsRes.data || []);
      } catch (err) {
        console.error('Budget fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user.villageId, fiscalYear]);

  // WebSocket for real-time budget updates
  useEffect(() => {
    if (!user.villageId) return;
    wsService.connect(() => {
      wsService.subscribe(`/topic/finance/village/${user.villageId}`, (data) => {
        // If it's a budget object (has totalAmount)
        if (data.totalAmount !== undefined) {
          setBudget(data);
        } else if (data.allocatedBudget !== undefined) {
          // If it's a project object, update the projects list
          setProjects((prev) => {
            const exists = prev.find(p => p.id === data.id);
            if (exists) {
              return prev.map(p => p.id === data.id ? data : p);
            }
            return [data, ...prev];
          });
          // Also refetch budget as spending may have updated
          financeService.getVillageBudget(user.villageId, fiscalYear)
            .then(res => setBudget(res.data))
            .catch(() => {});
        }
      });
    });
    return () => {
      wsService.unsubscribe(`/topic/finance/village/${user.villageId}`);
    };
  }, [user.villageId, fiscalYear]);

  const handleCreateBudget = async () => {
    if (!newBudgetAmount || parseFloat(newBudgetAmount) <= 0) {
      toast.warning('Please enter a valid amount!');
      return;
    }
    setCreating(true);
    try {
      const res = await financeService.allocateBudget(fiscalYear, parseFloat(newBudgetAmount));
      setBudget(res.data);
      setShowCreateBudget(false);
      setNewBudgetAmount('');
      toast.success('Budget allocated successfully! 💰');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to allocate budget!');
    } finally {
      setCreating(false);
    }
  };

  // Chart data
  const pieData = projects.length > 0
    ? projects.map((p) => ({ name: p.title, value: Number(p.allocatedBudget || 0) }))
    : [];

  const barData = projects.length > 0
    ? projects.map((p) => ({
        name: p.title.length > 15 ? p.title.slice(0, 15) + '...' : p.title,
        Allocated: Number(p.allocatedBudget || 0),
        Spent: Number(p.spentAmount || 0),
      }))
    : [];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload?.length) {
      return (
        <div className="rounded-lg px-3 py-2 text-xs" style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border-glass)' }}>
          <p className="font-semibold text-text-primary">{payload[0].name || payload[0].payload.name}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }}>
              {p.dataKey || 'Amount'}: ₹{Number(p.value).toLocaleString('en-IN')}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (!user.villageId) {
    return (
      <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">🏦</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Village Linked</h3>
          <p className="text-sm text-text-muted mt-1">You must be linked to a village to view the budget.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Budget Overview 💰
          </h1>
          <p className="text-sm text-text-secondary mt-1">Financial Year: {fiscalYear}</p>
        </div>
        {isAdmin && !budget && (
          <button onClick={() => setShowCreateBudget(true)} className="btn-vc btn-vc-primary">
            <IoAddCircleOutline className="text-lg" />
            Allocate Budget
          </button>
        )}
      </div>

      {/* Create Budget Modal Inline */}
      {showCreateBudget && (
        <div className="glass-card mb-6">
          <h3 className="text-base font-bold mb-4">Allocate New Budget</h3>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Total Amount (₹)</label>
              <input
                type="number"
                value={newBudgetAmount}
                onChange={(e) => setNewBudgetAmount(e.target.value)}
                placeholder="e.g. 5000000"
                className="input-vc"
              />
            </div>
            <button onClick={handleCreateBudget} disabled={creating} className="btn-vc btn-vc-primary">
              {creating ? 'Allocating...' : 'Allocate'}
            </button>
            <button onClick={() => setShowCreateBudget(false)} className="btn-vc btn-vc-ghost">
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card h-28 animate-pulse" />
          ))}
        </div>
      ) : !budget ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">💸</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Budget Allocated This Year</h3>
          <p className="text-sm text-text-muted mt-1">
            {isAdmin ? 'Click "Allocate Budget" to set the budget.' : 'Please wait for the Panchayat to allocate the budget.'}
          </p>
        </div>
      ) : (
        <>
          {/* Budget Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="glass-card glass-card-hover flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl stat-icon-green">
                <IoWalletOutline />
              </div>
              <div>
                <h3 className="text-xl font-bold">₹{Number(budget.totalAmount).toLocaleString('en-IN')}</h3>
                <p className="text-xs text-text-secondary">Total Budget</p>
              </div>
            </div>
            <div className="glass-card glass-card-hover flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl stat-icon-blue">💼</div>
              <div>
                <h3 className="text-xl font-bold">₹{Number(budget.allocatedAmount || 0).toLocaleString('en-IN')}</h3>
                <p className="text-xs text-text-secondary">Allocated to Projects</p>
              </div>
            </div>
            <div className="glass-card glass-card-hover flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl stat-icon-gold">📊</div>
              <div>
                <h3 className="text-xl font-bold">₹{Number(budget.spentAmount || 0).toLocaleString('en-IN')}</h3>
                <p className="text-xs text-text-secondary">Spent Amount</p>
              </div>
            </div>
            <div className="glass-card glass-card-hover flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl stat-icon-purple">🏦</div>
              <div>
                <h3 className="text-xl font-bold">₹{Number(budget.remainingAmount || 0).toLocaleString('en-IN')}</h3>
                <p className="text-xs text-text-secondary">Remaining Balance</p>
              </div>
            </div>
          </div>

          {/* Charts */}
          {projects.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Pie Chart */}
              <div className="glass-card">
                <h3 className="text-base font-bold mb-4">Budget Breakdown (Pie)</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%" cy="50%"
                      outerRadius={100}
                      innerRadius={50}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Bar Chart */}
              <div className="glass-card">
                <h3 className="text-base font-bold mb-4">Project-wise Spending</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={barData}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="Allocated" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Spent" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BudgetPage;
