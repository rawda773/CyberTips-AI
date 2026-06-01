import { motion } from 'framer-motion';

const PageMotion = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="min-h-full w-full"
    >
      {children}
    </motion.div>
  );
};

export default PageMotion;
