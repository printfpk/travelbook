import { AnimatePresence, motion } from 'framer-motion';

export const APPLE_EASE = [0.16, 1, 0.3, 1];

export const STEP_TRANSITION = {
  initial: { opacity: 0, y: 24, scale: 0.985, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -16, scale: 0.99, filter: 'blur(2px)' },
  transition: { duration: 0.55, ease: APPLE_EASE },
};

export const COPY_STAGGER = {
  hidden: { opacity: 0, y: 12 },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay, ease: APPLE_EASE },
  }),
};

export function PrimaryButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  ...rest
}) {
  return (
    <motion.button
      type={type}
      className={`primary ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.22, ease: APPLE_EASE }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function BackButton({ onClick }) {
  return (
    <motion.button
      type="button"
      className="back"
      onClick={onClick}
      whileHover={{ x: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2, ease: APPLE_EASE }}
    >
      ← Back
    </motion.button>
  );
}

export function InlineError({ message, id }) {
  return (
    <AnimatePresence mode="wait">
      {message ? (
        <motion.div
          key={message}
          id={id}
          role="alert"
          className="field-error"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.28, ease: APPLE_EASE }}
        >
          {message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

