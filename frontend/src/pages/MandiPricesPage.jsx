import { useEffect, useState } from 'react';
import { useToast } from '../components/common/Toast';
import agritechService from '../services/agritechService';
import { IoRefreshOutline, IoTrendingUpOutline, IoTrendingDownOutline } from 'react-icons/io5';

const MandiPricesPage = () => {
  const toast = useToast();
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const res = await agritechService.getMandiPrices();
      setPrices(res.data || []);
    } catch (err) {
      console.error('Mandi prices error:', err);
      toast.error('Failed to load Mandi prices. Please check the backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, []);

  const filteredPrices = prices.filter((p) =>
    p.commodity?.toLowerCase().includes(search.toLowerCase()) ||
    p.market?.toLowerCase().includes(search.toLowerCase()) ||
    p.state?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Mandi Bhav 🌾
          </h1>
          <p className="text-sm text-text-secondary mt-1">Today\'s fresh crop rates (Live from Redis Cache)</p>
        </div>
        <button onClick={fetchPrices} disabled={loading} className="btn-vc btn-vc-ghost">
          <IoRefreshOutline className={`text-lg ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search crop or market..."
          className="input-vc max-w-md"
        />
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="glass-card h-20 animate-pulse" />)}
        </div>
      ) : filteredPrices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="text-6xl mb-4 opacity-30">📉</div>
          <h3 className="text-lg font-semibold text-text-secondary">No Mandi Prices Found</h3>
          <p className="text-sm text-text-muted mt-1">
            Data from the Data.gov.in API may take a moment to load. Please try refreshing.
          </p>
        </div>
      ) : (
        /* Prices Table */
        <div className="glass-card overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
                  Crop
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
                  Mandi / State
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
                  Min Price (₹)
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
                  Max Price (₹)
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted" style={{ borderBottom: '1px solid var(--color-border-glass)' }}>
                  Modal Price (₹)
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPrices.map((p, idx) => (
                <tr key={idx} className="transition-colors hover:bg-bg-glass-light">
                  <td className="px-4 py-3 text-sm font-semibold" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    🌾 {p.commodity}
                  </td>
                  <td className="px-4 py-3 text-sm text-text-secondary" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    {p.market}{p.state ? `, ${p.state}` : ''}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-vc-green font-medium" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    ₹{Number(p.minPrice || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-vc-coral font-medium" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    ₹{Number(p.maxPrice || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-vc-gold font-bold" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    ₹{Number(p.modalPrice || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MandiPricesPage;
