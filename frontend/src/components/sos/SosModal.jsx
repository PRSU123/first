import { useState } from 'react';
import { IoClose, IoWarningOutline } from 'react-icons/io5';
import healthService from '../../services/healthService';
import { useToast } from '../common/Toast';

const EMERGENCY_TYPES = [
  { value: 'FIRE', label: '🔥 Aag' },
  { value: 'MEDICAL', label: '🏥 Medical' },
  { value: 'CRIME', label: '🚨 Crime' },
  { value: 'ANIMAL', label: '🐍 Jaanwar' },
  { value: 'GENERAL', label: '⚠️ General' },
];

const SosModal = ({ isOpen, onClose }) => {
  const [emergencyType, setEmergencyType] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const toast = useToast();

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emergencyType) { toast.warning('Please select an emergency type!'); return; }
    if (!location.trim()) { toast.warning('Location is required!'); return; }

    setLoading(true);
    try {
      await healthService.triggerSos(emergencyType, location, description);
      setSent(true);
      toast.success('SOS Alert sent to the entire village! 🚨');
    } catch (err) {
      toast.error(err.response?.data?.message || 'SOS bhejne mein error!');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmergencyType('');
    setLocation('');
    setDescription('');
    setSent(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-6 animate-scale-in"
        style={{
          background: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border-glass)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-vc-coral flex items-center gap-2">
            <IoWarningOutline className="text-xl" />
            {sent ? 'SOS Bhej Diya!' : 'Emergency SOS'}
          </h2>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-white hover:bg-vc-coral transition-all cursor-pointer border-none"
            style={{ background: 'var(--color-bg-tertiary)' }}
          >
            <IoClose />
          </button>
        </div>

        {sent ? (
          <div className="text-center py-4">
            <div className="text-5xl mb-3">🚨</div>
            <h3 className="text-base font-bold text-text-primary mb-1">SOS Bhej Diya Gaya!</h3>
            <p className="text-xs text-text-secondary mb-4">Notification sent to all village members.</p>
            <button onClick={handleClose} className="btn-vc btn-vc-primary w-full !py-2.5 !text-sm">Okay</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Emergency Type — 5 in a row */}
            <div className="mb-3">
              <label className="text-[0.65rem] font-medium text-text-secondary mb-1.5 block uppercase tracking-wider">Prakar *</label>
              <div className="grid grid-cols-5 gap-1.5">
                {EMERGENCY_TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setEmergencyType(type.value)}
                    className={`py-2 rounded-lg text-center text-[0.6rem] font-medium transition-all cursor-pointer border
                      ${emergencyType === type.value
                        ? 'border-vc-coral bg-vc-coral/10 text-vc-coral'
                        : 'border-border-glass bg-bg-secondary text-text-secondary hover:border-vc-coral'
                      }`}
                  >
                    <span className="text-base block">{type.label.split(' ')[0]}</span>
                    {type.label.split(' ')[1]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <label className="text-[0.65rem] font-medium text-text-secondary mb-1 block">Jagah *</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Near the village well..." className="input-vc !py-2 !text-xs" required />
            </div>

            <div className="mb-4">
              <label className="text-[0.65rem] font-medium text-text-secondary mb-1 block">Kya Hua? (Optional)</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail mein batayein..." rows={2} className="input-vc resize-none !py-2 !text-xs" />
            </div>

            <button type="submit" disabled={loading} className="btn-vc btn-vc-danger w-full !py-2.5 !text-sm">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Bhej Rahe Hain...
                </span>
              ) : (
                '🚨 SOS BHEJEIN'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default SosModal;
