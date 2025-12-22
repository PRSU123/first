import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import agritechService from '../services/agritechService';
import wsService from '../services/websocketService';
import {
  IoAddCircleOutline, IoCallOutline, IoTimeOutline, IoClose,
  IoCartOutline, IoListOutline, IoStorefrontOutline, IoCheckmarkCircle
} from 'react-icons/io5';

const EquipmentPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('browse');
  const [equipments, setEquipments] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [ownerLog, setOwnerLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showBooking, setShowBooking] = useState(null);
  const [bookHours, setBookHours] = useState(1);
  const [bookMinutes, setBookMinutes] = useState(0);
  const [booking, setBooking] = useState(false);

  const [form, setForm] = useState({ name: '', description: '', pricePerHour: '', photo: null });
  const [creating, setCreating] = useState(false);

  const fetchData = async () => {
    if (!user.villageId) return;
    setLoading(true);
    try {
      const [eqRes, bookRes, logRes] = await Promise.all([
        agritechService.getAllVillageEquipments(user.villageId),
        agritechService.getMyBookings(),
        agritechService.getOwnerBookingLog(),
      ]);
      setEquipments(eqRes.data || []);
      setMyBookings(bookRes.data || []);
      setOwnerLog(logRes.data || []);
    } catch (err) {
      console.error('Equipment fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user.villageId]);

  // WebSocket — real-time equipment updates
  useEffect(() => {
    if (!user.villageId) return;
    wsService.connect(() => {
      wsService.subscribe(`/topic/equipment/village/${user.villageId}`, () => {
        fetchData(); // Refresh all data on any equipment change
      });
      wsService.subscribe(`/topic/user-${user.userId}`, (data) => {
        if (typeof data === 'string' && data.includes('booked')) {
          toast.info(`🚜 ${data}`);
          fetchData();
        }
      });
    });
    return () => {
      wsService.unsubscribe(`/topic/equipment/village/${user.villageId}`);
      wsService.unsubscribe(`/topic/user-${user.userId}`);
    };
  }, [user.villageId, user.userId]);

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('description', form.description);
      formData.append('pricePerHour', parseFloat(form.pricePerHour));
      if (form.photo) formData.append('photo', form.photo);
      await agritechService.addEquipment(formData);
      setShowForm(false);
      setForm({ name: '', description: '', pricePerHour: '', photo: null });
      toast.success('Equipment added successfully! 🚜');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add equipment!');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await agritechService.toggleAvailability(id);
      toast.success('Availability updated!');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Toggle failed!');
    }
  };

  const handleBook = async () => {
    if (bookHours === 0 && bookMinutes === 0) {
      toast.warning('Please book for at least 1 minute!');
      return;
    }
    setBooking(true);
    try {
      const res = await agritechService.bookEquipment(showBooking.id, bookHours, bookMinutes);
      toast.success(`Booking confirmed! Total: ₹${res.data.totalCost} 🎉`);
      setShowBooking(null);
      setBookHours(1);
      setBookMinutes(0);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed!');
    } finally {
      setBooking(false);
    }
  };

  const totalCostPreview = showBooking
    ? ((bookHours + bookMinutes / 60) * (showBooking.pricePerHour || 0)).toFixed(2)
    : 0;

  const availableEquipments = equipments.filter(eq => eq.available);

  const TABS = [
    { id: 'browse', label: 'Browse & Book', icon: <IoStorefrontOutline /> },
    { id: 'rentals', label: 'My Rentals', icon: <IoCartOutline /> },
    { id: 'listings', label: 'My Listings & Logs', icon: <IoListOutline /> },
  ];

  const formatDateTime = (dt) => {
    if (!dt) return '-';
    return new Date(dt).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight gradient-text">
            Equipment Marketplace 🚜
          </h1>
          <p className="text-sm text-text-secondary mt-1">Rent or list farm equipment</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-vc btn-vc-primary">
          <IoAddCircleOutline className="text-lg" />
          Add Equipment
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap
              ${activeTab === tab.id
                ? 'border-vc-green bg-vc-green/10 text-vc-green'
                : 'border-border-glass bg-bg-secondary text-text-secondary hover:text-text-primary'
              }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Add Equipment Form */}
      {showForm && (
        <div className="glass-card mb-6">
          <h3 className="text-base font-bold mb-4">Add New Equipment</h3>
          <form onSubmit={handleAddEquipment} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Name</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. John Deere Tractor" className="input-vc" required />
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Rate (₹/Hour)</label>
              <input type="number" value={form.pricePerHour} onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })} placeholder="500" className="input-vc" required />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Equipment description..." rows={2} className="input-vc resize-y" required />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-text-secondary mb-1.5 block">Photo (Optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files[0] })} className="input-vc" />
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={creating} className="btn-vc btn-vc-primary">
                {creating ? 'Adding...' : 'Add Equipment'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-vc btn-vc-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <div key={i} className="glass-card h-60 animate-pulse" />)}
        </div>
      ) : (
        <>
          {/* ===== TAB: Browse & Book ===== */}
          {activeTab === 'browse' && (
            availableEquipments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-6xl mb-4 opacity-30">🚜</div>
                <h3 className="text-lg font-semibold text-text-secondary">No Equipment Available</h3>
                <p className="text-sm text-text-muted mt-1">Add your equipment using the button above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {availableEquipments.map((eq) => (
                  <div key={eq.id} className="glass-card glass-card-hover flex flex-col">
                    {eq.photoUrl ? (
                      <img src={eq.photoUrl} alt={eq.name} className="w-full h-40 object-cover rounded-xl mb-4" />
                    ) : (
                      <div className="w-full h-40 rounded-xl mb-4 flex items-center justify-center text-5xl" style={{ background: 'var(--color-bg-tertiary)' }}>🚜</div>
                    )}
                    <h3 className="text-base font-bold mb-1">{eq.name}</h3>
                    <p className="text-sm text-text-secondary mb-3 flex-1 line-clamp-2">{eq.description}</p>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-lg font-bold text-vc-gold">₹{eq.pricePerHour}/hr</span>
                      <span className="badge-vc badge-completed">Available</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-text-muted mb-4">
                      <span>👤 {eq.ownerName}</span>
                      <a href={`tel:${eq.ownerPhone}`} className="flex items-center gap-1 text-vc-blue hover:underline">
                        <IoCallOutline /> {eq.ownerPhone}
                      </a>
                    </div>
                    <div className="flex gap-2">
                      {eq.ownerPhone !== user.phone ? (
                        <button onClick={() => setShowBooking(eq)} className="btn-vc btn-vc-primary flex-1 py-2 text-xs">
                          Book Now 📅
                        </button>
                      ) : (
                        <button onClick={() => handleToggle(eq.id)} className="btn-vc btn-vc-ghost flex-1 py-2 text-xs">
                          🔴 Mark Unavailable
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* ===== TAB: My Rentals ===== */}
          {activeTab === 'rentals' && (
            myBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-6xl mb-4 opacity-30">📋</div>
                <h3 className="text-lg font-semibold text-text-secondary">No Bookings Yet</h3>
                <p className="text-sm text-text-muted mt-1">Your booking history will appear here.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {myBookings.map((b) => (
                  <div key={b.bookingId} className="glass-card glass-card-hover">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: 'var(--color-bg-tertiary)' }}>
                        {b.equipmentPhotoUrl ? <img src={b.equipmentPhotoUrl} className="w-full h-full object-cover rounded-xl" /> : '🚜'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-sm font-bold">{b.equipmentName}</h3>
                          <span className={`badge-vc ${b.status === 'ACTIVE' ? 'badge-in-progress' : b.status === 'COMPLETED' ? 'badge-completed' : 'badge-escalated'}`}>
                            {b.status === 'ACTIVE' ? '⏳ Active' : b.status === 'COMPLETED' ? '✅ Completed' : '❌ Cancelled'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-text-secondary mt-2">
                          <div><span className="text-text-muted">Duration:</span> {b.rentalHours}h {b.rentalMinutes}m</div>
                          <div><span className="text-text-muted">Cost:</span> <span className="text-vc-gold font-semibold">₹{b.totalCost}</span></div>
                          <div><span className="text-text-muted">Booked:</span> {formatDateTime(b.bookedAt)}</div>
                          <div><span className="text-text-muted">Owner:</span> {b.ownerName} ({b.ownerPhone})</div>
                        </div>
                        {b.status === 'ACTIVE' && b.availableAgainAt && (
                          <div className="mt-2 text-xs text-vc-blue flex items-center gap-1">
                            <IoTimeOutline /> Returns at: {formatDateTime(b.availableAgainAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* ===== TAB: My Listings & Logs ===== */}
          {activeTab === 'listings' && (
            <div>
              {/* My Listed Equipment */}
              <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                <IoStorefrontOutline className="text-vc-green" /> My Listed Equipment
              </h3>
              {equipments.filter(eq => eq.ownerPhone === user.phone).length === 0 ? (
                <p className="text-sm text-text-muted mb-6">You haven't listed any equipment yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {equipments.filter(eq => eq.ownerPhone === user.phone).map(eq => (
                    <div key={eq.id} className="glass-card">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{eq.photoUrl ? '📷' : '🚜'}</span>
                        <div>
                          <h4 className="text-sm font-bold">{eq.name}</h4>
                          <span className="text-xs text-vc-gold">₹{eq.pricePerHour}/hr</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`badge-vc ${eq.available ? 'badge-completed' : 'badge-escalated'}`}>
                          {eq.available ? 'Available' : 'Booked'}
                        </span>
                        <button onClick={() => handleToggle(eq.id)} className="text-xs text-vc-blue hover:underline cursor-pointer bg-transparent border-none">
                          {eq.available ? 'Mark Unavailable' : 'Mark Available'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Booking Log */}
              <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                <IoListOutline className="text-vc-blue" /> Booking Log (People who booked your equipment)
              </h3>
              {ownerLog.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="text-4xl mb-3 opacity-30">📜</div>
                  <p className="text-sm text-text-muted">No bookings received yet.</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {ownerLog.map((b) => (
                    <div key={b.bookingId} className="glass-card py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <IoCheckmarkCircle className={b.status === 'ACTIVE' ? 'text-vc-blue' : 'text-vc-green'} />
                          <div>
                            <span className="text-sm font-semibold">{b.renterName}</span>
                            <span className="text-xs text-text-muted ml-2">({b.renterPhone})</span>
                            <span className="text-xs text-text-secondary ml-2">booked <strong>{b.equipmentName}</strong></span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-vc-gold">₹{b.totalCost}</div>
                          <div className="text-[0.65rem] text-text-muted">{b.rentalHours}h {b.rentalMinutes}m</div>
                        </div>
                      </div>
                      <div className="text-[0.65rem] text-text-muted mt-1">
                        {formatDateTime(b.bookedAt)} • <span className={b.status === 'ACTIVE' ? 'text-vc-blue' : 'text-vc-green'}>{b.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Booking Modal */}
      {showBooking && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-6 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowBooking(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-8 animate-scale-in"
            style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border-glass)', boxShadow: '0 12px 40px rgba(0,0,0,0.4)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Book Equipment ⏰</h2>
              <button onClick={() => setShowBooking(null)} className="w-9 h-9 rounded-full flex items-center justify-center text-text-secondary hover:text-white hover:bg-vc-coral transition-all cursor-pointer border-none text-lg" style={{ background: 'var(--color-bg-tertiary)' }}>
                <IoClose />
              </button>
            </div>

            <p className="text-sm text-text-secondary mb-4">
              <strong>{showBooking.name}</strong> — ₹{showBooking.pricePerHour}/hour
            </p>

            <div className="rounded-xl p-3 mb-4 text-xs text-vc-blue" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
              ⏱️ Equipment will be reserved for your booking time + 30 min buffer, then auto-released.
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs font-medium text-text-secondary mb-1.5 block">Hours</label>
                <input type="number" min={0} max={24} value={bookHours} onChange={(e) => setBookHours(parseInt(e.target.value) || 0)} className="input-vc" />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary mb-1.5 block">Minutes</label>
                <input type="number" min={0} max={59} value={bookMinutes} onChange={(e) => setBookMinutes(parseInt(e.target.value) || 0)} className="input-vc" />
              </div>
            </div>

            <div className="rounded-xl p-4 mb-6 text-center" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' }}>
              <p className="text-xs text-text-secondary">Total Rent</p>
              <p className="text-3xl font-bold text-vc-green">₹{totalCostPreview}</p>
            </div>

            <button onClick={handleBook} disabled={booking} className="btn-vc btn-vc-primary w-full py-3.5">
              {booking ? 'Booking...' : 'Confirm Booking ✅'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquipmentPage;
