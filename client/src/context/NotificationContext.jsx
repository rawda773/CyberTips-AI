import { createContext, useState, useContext, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiX, FiCheckCircle, FiAlertTriangle, FiAlertCircle, FiInfo } from 'react-icons/fi';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeNotification = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addNotification = useCallback((title, message, type = 'info') => {
    const id = 'toast_' + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, title, message, type }]);

    // Auto remove after 5 seconds using the local remove implementation
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  return (
    <NotificationContext.Provider value={{ addNotification, removeNotification }}>
      {children}
      
      {/* Global Animated Toast Portal */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => {
            let icon = <FiInfo className="w-5 h-5 text-cyber-blue" />;
            let borderColor = 'border-cyber-blue/30';
            let shadowColor = 'shadow-cyber-blue/10';
            
            if (toast.type === 'success') {
              icon = <FiCheckCircle className="w-5 h-5 text-cyber-success" />;
              borderColor = 'border-cyber-success/30';
              shadowColor = 'shadow-cyber-success/10';
            } else if (toast.type === 'warning') {
              icon = <FiAlertTriangle className="w-5 h-5 text-cyber-warning" />;
              borderColor = 'border-cyber-warning/30';
              shadowColor = 'shadow-cyber-warning/10';
            } else if (toast.type === 'danger') {
              icon = <FiAlertCircle className="w-5 h-5 text-cyber-danger" />;
              borderColor = 'border-cyber-danger/30';
              shadowColor = 'shadow-cyber-danger/10';
            }

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 100, transition: { duration: 0.2 } }}
                className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border glass-panel shadow-lg ${borderColor} ${shadowColor}`}
              >
                <div className="mt-0.5">{icon}</div>
                <div className="flex-1">
                  <h4 className="font-semibold text-cyber-text text-sm">{toast.title}</h4>
                  <p className="text-xs text-cyber-muted mt-1 leading-relaxed">{toast.message}</p>
                </div>
                <button
                  onClick={() => removeNotification(toast.id)}
                  className="text-cyber-muted hover:text-cyber-text transition-colors"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
