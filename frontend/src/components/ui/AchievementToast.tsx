import { motion, AnimatePresence } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AchievementToastProps {
  title: string;
  description: string;
  visible: boolean;
  onDone?: () => void;
}

const AchievementToast = ({ title, description, visible, onDone }: AchievementToastProps) => {
  useEffect(() => {
    if (visible && onDone) {
      const t = setTimeout(onDone, 4000);
      return () => clearTimeout(t);
    }
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="achievement-toast"
        >
          <div className="w-10 h-10 rounded-xl bg-yellow-400/20 border border-yellow-400/50 flex items-center justify-center shrink-0">
            <Trophy size={20} className="text-yellow-400" />
          </div>
          <div>
            <div className="text-xs font-mono text-yellow-400 font-bold uppercase tracking-widest">Achievement Unlocked</div>
            <div className="text-white font-bold text-sm mt-0.5">{title}</div>
            <div className="text-gray-400 text-xs mt-0.5">{description}</div>
          </div>
          {/* Progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/5 rounded-b-xl overflow-hidden">
            <motion.div
              className="h-full bg-yellow-400/60"
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 4, ease: 'linear' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Hook for triggering achievements
export const useAchievement = () => {
  const [achievement, setAchievement] = useState<{ title: string; description: string } | null>(null);
  const [visible, setVisible] = useState(false);

  const unlock = (title: string, description: string) => {
    setAchievement({ title, description });
    setVisible(true);
  };

  const dismiss = () => setVisible(false);

  const Toast = () =>
    achievement ? (
      <AchievementToast
        title={achievement.title}
        description={achievement.description}
        visible={visible}
        onDone={dismiss}
      />
    ) : null;

  return { unlock, Toast };
};

export default AchievementToast;
