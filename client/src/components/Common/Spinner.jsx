import { motion } from 'framer-motion';

const Spinner = ({ size = 'md', color = 'purple' }) => {
  const sizeClasses = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  const colorClasses = {
    purple: 'border-cyber-purple border-t-transparent',
    blue: 'border-cyber-blue border-t-transparent',
    success: 'border-cyber-success border-t-transparent',
  };

  return (
    <div className="flex items-center justify-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
        className={`rounded-full ${sizeClasses[size] || sizeClasses.md} ${colorClasses[color] || colorClasses.purple}`}
      />
    </div>
  );
};

export default Spinner;
