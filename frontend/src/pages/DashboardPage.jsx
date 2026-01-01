import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import grievanceService from '../services/grievanceService';
import financeService from '../services/financeService';
import healthService from '../services/healthService';
import announcementService from '../services/announcementService';
import { Link } from 'react-router-dom';
import {
  IoDocumentTextOutline, IoWalletOutline, IoWarningOutline,
  IoCheckmarkCircleOutline, IoTimeOutline, IoTrendingUpOutline,
  IoChevronForwardOutline, IoMegaphoneOutline, IoHardwareChipOutline
} from 'react-icons/io5';

const DashboardPage = () => {
  const { user, isAdmin, isFarmer, isVillager, isAuditor } = useAuth();
  const [data, setData] = useState({
    grievances: [],
    budget: null,
    sosCount: 0,
    announcements: [],
    loading: true
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        let grievances = [];
        if (isAdmin || isAuditor) {
          if (user.villageId) {
            const res = await grievanceService.getByVillage(user.villageId);
            grievances = res.data || [];
          }
        } else {
          try {
            const res = await grievanceService.getMy();
            grievances = res.data || [];
          } catch { grievances = []; }
        }

        let budget = null;
        if (user.villageId) {
          try {
            const currentYear = new Date().getFullYear();
            const fiscalYear = new Date().getMonth() >= 3
              ? `${currentYear}-${(currentYear + 1).toString().slice(2)}`
              : `${currentYear - 1}-${currentYear.toString().slice(2)}`;
            const res = await financeService.getVillageBudget(user.villageId, fiscalYear);
            budget = res.data;
          } catch { budget = null; }
        }

        let sosAlerts = [];
        let announcements = [];
        if (user.villageId) {
          try {
            const [sosRes, annRes] = await Promise.all([
              healthService.getActiveEmergencies(user.villageId),
              announcementService.getByVillage(user.villageId)
            ]);
            sosAlerts = sosRes.data || [];
            announcements = annRes.data || [];
          } catch {
            sosAlerts = [];
            announcements = [];
          }
        }

        setData({
          grievances: grievances.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
          budget,
          sosCount: sosAlerts.length,
          announcements: announcements.slice(0, 3), // Show top 3
          loading: false
        });
      } catch (err) {
        console.error('Dashboard fetch error:', err);
        setData(prev => ({ ...prev, loading: false }));
      }
    };

    fetchDashboardData();
  }, [user]);

  const { grievances, budget, sosCount, announcements, loading } = data;
  const pending = grievances.filter(g => g.status === 'PENDING' || g.status === 'REOPENED').length;
  const resolved = grievances.filter(g => g.status === 'RESOLVED').length;

  if (loading) {
    return (
      <div className="p-6 h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-vc-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Calculate budget percentage
  const budgetPercent = budget && budget.totalAmount > 0 
    ? Math.min((budget.spentAmount / budget.totalAmount) * 100, 100) 
    : 0;

  return (
    <div className="p-4 md:p-6 h-full overflow-y-auto no-scrollbar animate-fade-in">
      
      {/* Dense Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-max">
        
        {/* Widget 1: Budget Circular UI */}
        <div className="glass-card p-5 relative overflow-hidden xl:col-span-1 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-text-primary">Panchayat Budget</h3>
            <IoWalletOutline className="text-text-muted" />
          </div>
          
          <div className="flex items-center gap-6">
            {/* Donut Chart Mock */}
            <div className="relative w-20 h-20 flex-shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="32" stroke="var(--color-bg-tertiary)" strokeWidth="8" fill="none" />
                <circle cx="40" cy="40" r="32" stroke="url(#gradient)" strokeWidth="8" fill="none" 
                  strokeDasharray={`${(budgetPercent / 100) * 200} 200`} strokeLinecap="round" />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="var(--color-vc-green)" />
                    <stop offset="100%" stopColor="var(--color-vc-blue)" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-xs font-bold">{budgetPercent.toFixed(0)}%</span>
              </div>
            </div>
            
            <div className="flex-1">
              <div className="mb-2">
                <p className="text-[0.65rem] text-text-muted uppercase tracking-wider">Spent</p>
                <p className="text-lg font-bold text-white">₹{budget ? Number(budget.spentAmount).toLocaleString('en-IN') : '0'}</p>
              </div>
              <div>
                <p className="text-[0.65rem] text-text-muted uppercase tracking-wider">Remaining</p>
                <p className="text-sm font-semibold text-vc-green">₹{budget ? Number(budget.totalAmount - budget.spentAmount).toLocaleString('en-IN') : '0'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Widget 2: Recent Complaints (Scrollable list) */}
        <div className="glass-card flex flex-col xl:col-span-1 md:col-span-1 h-[220px]">
          <div className="flex items-center justify-between p-4 border-b border-white/5 flex-shrink-0">
            <h3 className="text-sm font-bold text-text-primary">
              {isAdmin ? 'Village Grievances' : 'My Grievances'} ({grievances.length})
            </h3>
            <Link to="/grievances" className="text-text-muted hover:text-white transition-colors">
              <IoChevronForwardOutline />
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar p-2">
            {grievances.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-4">No grievances.</p>
            ) : (
              grievances.slice(0, 5).map(g => (
                <div key={g.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors mb-1">
                  <div className="min-w-0 pr-2">
                    <p className="text-[0.8rem] font-semibold text-text-primary truncate">{g.title}</p>
                    <p className="text-[0.65rem] text-text-muted truncate">{g.category}</p>
                  </div>
                  <span className={`text-[0.6rem] px-2 py-0.5 rounded-full font-medium whitespace-nowrap
                    ${g.status === 'RESOLVED' ? 'bg-vc-green/10 text-vc-green border border-vc-green/20' : 
                      g.status === 'IN_PROGRESS' ? 'bg-vc-blue/10 text-vc-blue border border-vc-blue/20' : 
                      'bg-vc-gold/10 text-vc-gold border border-vc-gold/20'}`}>
                    {g.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Widget 3: Quick Stats Grid (2x2) */}
        <div className="grid grid-cols-2 gap-3 xl:col-span-1 md:col-span-2">
          <div className="glass-card p-4 flex flex-col justify-center">
            <div className="w-7 h-7 rounded-lg bg-vc-blue/10 text-vc-blue flex items-center justify-center mb-2">
              <IoDocumentTextOutline />
            </div>
            <p className="text-[0.65rem] text-text-muted">Total Grievances</p>
            <p className="text-xl font-bold">{grievances.length}</p>
          </div>
          <div className="glass-card p-4 flex flex-col justify-center">
            <div className="w-7 h-7 rounded-lg bg-vc-green/10 text-vc-green flex items-center justify-center mb-2">
              <IoCheckmarkCircleOutline />
            </div>
            <p className="text-[0.65rem] text-text-muted">Resolved</p>
            <p className="text-xl font-bold">{resolved}</p>
          </div>
          <div className="glass-card p-4 flex flex-col justify-center">
            <div className="w-7 h-7 rounded-lg bg-vc-gold/10 text-vc-gold flex items-center justify-center mb-2">
              <IoTimeOutline />
            </div>
            <p className="text-[0.65rem] text-text-muted">Pending</p>
            <p className="text-xl font-bold">{pending}</p>
          </div>
          <div className="glass-card p-4 flex flex-col justify-center border border-vc-coral/20 bg-vc-coral/5 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-10">
              <IoWarningOutline className="text-7xl text-vc-coral" />
            </div>
            <div className="w-7 h-7 rounded-lg bg-vc-coral/20 text-vc-coral flex items-center justify-center mb-2 relative z-10">
              <IoWarningOutline />
            </div>
            <p className="text-[0.65rem] text-text-muted relative z-10">Active SOS Alerts</p>
            <p className="text-xl font-bold text-vc-coral relative z-10">{sosCount}</p>
          </div>
        </div>

        {/* Widget 4: Announcements / Quick Tips */}
        <div className="glass-card flex flex-col xl:col-span-1 md:col-span-1 h-[220px]">
          <div className="flex items-center justify-between p-4 border-b border-white/5 flex-shrink-0">
            <div className="flex items-center gap-2">
              <IoMegaphoneOutline className="text-vc-blue" />
              <h3 className="text-sm font-bold text-text-primary">Announcements</h3>
            </div>
            <Link to="/announcements" className="text-text-muted hover:text-white transition-colors">
              <IoChevronForwardOutline />
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3">
            {announcements.length === 0 ? (
              <p className="text-[0.7rem] text-text-muted text-center mt-8">No announcements</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className={`border-l-2 pl-3 ${a.priority === 'URGENT' ? 'border-vc-coral' : a.priority === 'IMPORTANT' ? 'border-vc-gold' : 'border-vc-blue'}`}>
                  <p className="text-[0.75rem] font-semibold text-white truncate">{a.title}</p>
                  <p className="text-[0.65rem] text-text-muted mt-0.5 truncate">{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Widget 5: Quick Links / Shortcuts */}
        {!isAuditor && (
          <div className="xl:col-span-4 md:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
            <Link to="/mandi-prices" className="glass-card glass-card-hover p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-vc-blue/10 text-vc-blue flex items-center justify-center text-lg flex-shrink-0">
                <IoTrendingUpOutline />
              </div>
              <div>
                <p className="text-[0.75rem] font-bold text-white">Mandi Prices</p>
                <p className="text-[0.6rem] text-text-muted">Latest crop rates</p>
              </div>
            </Link>
            
            <Link to="/equipment" className="glass-card glass-card-hover p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-vc-green/10 text-vc-green flex items-center justify-center text-lg flex-shrink-0">
                <IoHardwareChipOutline />
              </div>
              <div>
                <p className="text-[0.75rem] font-bold text-white">Agri Market</p>
                <p className="text-[0.6rem] text-text-muted">Rent equipment</p>
              </div>
            </Link>

            <Link to="/grievances/new" className="glass-card glass-card-hover p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-vc-gold/10 text-vc-gold flex items-center justify-center text-lg flex-shrink-0">
                <IoDocumentTextOutline />
              </div>
              <div>
                <p className="text-[0.75rem] font-bold text-white">New Grievance</p>
                <p className="text-[0.6rem] text-text-muted">Report an issue</p>
              </div>
            </Link>

            <Link to="/sos" className="glass-card glass-card-hover p-4 flex items-center gap-3 border border-vc-coral/30">
              <div className="w-10 h-10 rounded-full bg-vc-coral/10 text-vc-coral flex items-center justify-center text-lg flex-shrink-0 sos-pulse">
                <IoWarningOutline />
              </div>
              <div>
                <p className="text-[0.75rem] font-bold text-vc-coral">Emergency</p>
                <p className="text-[0.6rem] text-text-muted">Send SOS alert</p>
              </div>
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};

export default DashboardPage;
