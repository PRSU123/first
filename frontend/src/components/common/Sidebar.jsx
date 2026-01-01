import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  IoHomeOutline, IoDocumentTextOutline, IoWalletOutline, IoConstructOutline,
  IoLeafOutline, IoHardwareChipOutline, IoDocumentOutline, IoWarningOutline,
  IoLogOutOutline, IoStorefrontOutline, IoClose
} from 'react-icons/io5';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout, isAdmin, isFarmer, isVillager, isAuditor } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const getRoleLabel = (role) => {
    const labels = {
      VILLAGER: 'Graameen',
      FARMER: 'Kisan',
      PANCHAYAT_ADMIN: 'Sarpanch',
      AUDITOR: 'Auditor',
    };
    return labels[role] || role;
  };

  // Navigation items based on role
  const navItems = [];

  // Dashboard — all roles
  navItems.push({ to: '/dashboard', icon: <IoHomeOutline />, label: 'Dashboard' });

  // Grievances
  if (isVillager || isFarmer) {
    navItems.push({ to: '/grievances', icon: <IoDocumentTextOutline />, label: 'My Grievances' });
    navItems.push({ to: '/grievances/new', icon: <IoDocumentTextOutline />, label: 'Report Grievance' });
  }
  if (isAdmin) {
    navItems.push({ to: '/grievances', icon: <IoDocumentTextOutline />, label: 'Village Grievances' });
  }
  if (isAuditor) {
    navItems.push({ to: '/grievances', icon: <IoDocumentTextOutline />, label: 'Grievances (Read-Only)' });
  }

  // Announcements (All roles)
  navItems.push({ to: '/announcements', icon: <IoDocumentOutline />, label: 'Announcements' });

  // Finance
  navItems.push({ to: '/budget', icon: <IoWalletOutline />, label: 'Budget Overview' });
  navItems.push({ to: '/projects', icon: <IoConstructOutline />, label: 'Projects' });

  // AgriTech (Not for auditors)
  if (!isAuditor) {
    navItems.push({ section: 'AgriTech' });
    navItems.push({ to: '/mandi-prices', icon: <IoStorefrontOutline />, label: 'Mandi Prices' });
    navItems.push({ to: '/equipment', icon: <IoHardwareChipOutline />, label: 'Agri Market' });
  }

  if (isFarmer) {
    navItems.push({ to: '/soil-cards', icon: <IoLeafOutline />, label: 'Soil Health Cards' });
  }

  // SOS
  if (!isAuditor) {
    navItems.push({ section: 'Emergency' });
    navItems.push({ to: '/sos', icon: <IoWarningOutline />, label: 'SOS Alerts' });
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[99] md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative top-0 left-0 w-[240px] h-full flex flex-col flex-shrink-0 z-[100] transition-transform duration-300
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        style={{
          background: 'var(--color-bg-secondary)',
          borderRight: '1px solid var(--color-border-glass)',
        }}
      >
        {/* Header - Logo */}
        <div className="px-4 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xl">🏘️</span>
            <span className="text-base font-extrabold gradient-text-blue">VillageConnect</span>
          </div>
          <button
            onClick={onClose}
            className="md:hidden text-text-secondary hover:text-text-primary bg-transparent border-none cursor-pointer text-xl"
          >
            <IoClose />
          </button>
        </div>

        {/* User Profile (Moved to Top for dense layout) */}
        <div className="px-4 py-4" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--color-vc-green), var(--color-vc-blue))' }}
            >
              {getInitials(user?.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[0.8rem] font-semibold text-text-primary truncate">{user?.name}</div>
              <div className="text-[0.65rem] text-text-muted">{getRoleLabel(user?.role)}</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-3 overflow-y-auto no-scrollbar">
          {navItems.map((item, idx) => {
            if (item.section) {
              return (
                <div
                  key={idx}
                  className="text-[0.6rem] font-bold uppercase tracking-[1px] px-2 pt-4 pb-1"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {item.section}
                </div>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[0.8rem] transition-all duration-150 mb-0.5
                  ${isActive
                    ? 'bg-vc-green/10 text-vc-green font-semibold border-l-2 border-vc-green'
                    : 'text-text-secondary hover:bg-bg-glass-light hover:text-text-primary border-l-2 border-transparent'
                  }`
                }
              >
                <span className="text-lg w-5 text-center flex-shrink-0">{item.icon}</span>
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer — Logout only */}
        <div className="p-3" style={{ borderTop: '1px solid var(--color-border-glass)' }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[0.8rem] text-text-muted hover:text-vc-coral hover:bg-vc-coral/10 transition-all cursor-pointer bg-transparent border-none"
          >
            <IoLogOutOutline className="text-lg" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
