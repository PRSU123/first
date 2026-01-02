import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', password: '', confirmPassword: '', role: 'VILLAGER',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords match nahi ho rahe!');
      return;
    }
    if (formData.phone.length !== 10) {
      setError('Phone number 10 digit ka hona chahiye!');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: formData.name,
        phone: formData.phone,
        email: formData.email || null,
        password: formData.password,
        role: formData.role,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center p-4">
      <div className="w-full max-w-[450px]">
        <div className="rounded-2xl px-8 py-8"
          style={{ background: 'rgba(30, 41, 59, 0.7)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="text-center mb-6">
            <h1 className="text-2xl font-extrabold">Register</h1>
            <p className="text-xs text-gray-400 mt-1">VillageConnect account banayein</p>
          </div>

          {error && (
            <div className="rounded-lg px-3 py-2 mb-4 text-xs text-red-400"
              style={{ background: 'rgba(244,63,94,0.1)' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <input name="name" value={formData.name} onChange={handleChange}
              placeholder="Full Name" required
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }} />

            <input name="phone" value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              placeholder="Phone Number (10 digit)" required
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }} />

            <input name="email" value={formData.email} onChange={handleChange}
              placeholder="Email (optional)" type="email"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }} />

            <select name="role" value={formData.role} onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }}>
              <option value="VILLAGER">Villager</option>
              <option value="FARMER">Farmer</option>
              <option value="PANCHAYAT_ADMIN">Panchayat Admin</option>
              <option value="AUDITOR">Auditor</option>
            </select>

            <input name="password" value={formData.password} onChange={handleChange}
              placeholder="Password" type="password" required
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }} />

            <input name="confirmPassword" value={formData.confirmPassword} onChange={handleChange}
              placeholder="Confirm Password" type="password" required
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: '#f1f5f9' }} />

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              {loading ? 'Registering...' : 'Register'}
            </button>
          </form>

          <div className="text-center mt-5 text-xs text-gray-400">
            Already have account?{' '}
            <Link to="/login" className="text-green-400 font-semibold">Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;