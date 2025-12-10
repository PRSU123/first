import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('vc_token');
    const savedUser = localStorage.getItem('vc_user');
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('vc_token');
        localStorage.removeItem('vc_refreshToken');
        localStorage.removeItem('vc_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (phone, password) => {
    const res = await authService.login({ phone, password });
    const { token, refreshToken, userId, name, role, villageId } = res.data;

    localStorage.setItem('vc_token', token);
    localStorage.setItem('vc_refreshToken', refreshToken);

    const userData = { userId, name, role, villageId, phone };
    localStorage.setItem('vc_user', JSON.stringify(userData));
    setUser(userData);

    return userData;
  };

  const register = async (data) => {
    const res = await authService.register(data);
    const { token, refreshToken, userId, name, role, villageId } = res.data;

    localStorage.setItem('vc_token', token);
    localStorage.setItem('vc_refreshToken', refreshToken);

    const userData = { userId, name, role, villageId, phone: data.phone };
    localStorage.setItem('vc_user', JSON.stringify(userData));
    setUser(userData);

    return userData;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore errors on logout
    }
    localStorage.removeItem('vc_token');
    localStorage.removeItem('vc_refreshToken');
    localStorage.removeItem('vc_user');
    setUser(null);
  };

  const isAdmin = user?.role === 'PANCHAYAT_ADMIN';
  const isFarmer = user?.role === 'FARMER';
  const isVillager = user?.role === 'VILLAGER';
  const isAuditor = user?.role === 'AUDITOR';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAdmin,
        isFarmer,
        isVillager,
        isAuditor,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
