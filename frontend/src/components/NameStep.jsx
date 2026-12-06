import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  InlineError,
  PrimaryButton,
} from './StepControls';

export default function NameStep({ value, onChange, onNext, onBack }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Please enter your name');
      inputRef.current?.focus();
      return;
    }
    onChange(trimmed);
    onNext();
  };

  return (
    <form className="step-screen" onSubmit={handleSubmit} noValidate>
      <motion.div
        className="kicker"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0}
      >
        First things first
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        What should
        <br />
        we call you?
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        Every beautiful creation starts with a name.
      </motion.p>

      <motion.div
        className="answer-area"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.14, ease: APPLE_EASE }}
      >
        <label htmlFor="name" className="sr-only">
          Your name
        </label>
        <input
          ref={inputRef}
          id="name"
          type="text"
          className={`big-input ${error ? 'has-error' : ''}`}
          autoComplete="name"
          placeholder="Your name"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'name-error' : 'name-note'}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) setError('');
          }}
        />
        <div id="name-note" className="input-note">
          Your name, just as you&apos;d like it on your order.
        </div>

        <InlineError id="name-error" message={error} />

        <PrimaryButton type="submit" className="continue">
          <span>Continue</span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </PrimaryButton>
      </motion.div>

      <BackButton onClick={onBack} />
    </form>
  );
}

