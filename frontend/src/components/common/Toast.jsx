import { useState, useCallback, createContext, useContext } from 'react';
import { IoClose, IoCheckmarkCircle, IoAlertCircle, IoWarning, IoInformationCircle } from 'react-icons/io5';

const ToastContext = createContext(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};

const ICONS = {
  success: <IoCheckmarkCircle className="text-vc-green text-xl flex-shrink-0" />,
  error: <IoAlertCircle className="text-vc-coral text-xl flex-shrink-0" />,
  warning: <IoWarning className="text-vc-gold text-xl flex-shrink-0" />,
  info: <IoInformationCircle className="text-vc-blue text-xl flex-shrink-0" />,
};

const BORDER_COLORS = {
  success: 'border-l-vc-green',
  error: 'border-l-vc-coral',
  warning: 'border-l-vc-gold',
  info: 'border-l-vc-blue',
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), duration);
  }, [removeToast]);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Toast Container */}
      <div className="fixed top-20 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-xl border-l-4 ${BORDER_COLORS[t.type]} min-w-[300px] max-w-[420px] animate-slide-in-right`}
            style={{
              background: 'var(--color-bg-secondary)',
              border: '1px solid var(--color-border-glass)',
              borderLeftWidth: '4px',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
            }}
          >
            {ICONS[t.type]}
            <span className="text-sm text-text-primary flex-1">{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              className="text-text-muted hover:text-text-primary transition-colors cursor-pointer bg-transparent border-none"
            >
              <IoClose className="text-lg" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
