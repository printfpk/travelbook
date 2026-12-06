import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  InlineError,
  PrimaryButton,
} from './StepControls';

export default function PhoneStep({ value, onChange, onNext, onBack }) {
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
    if (trimmed.replace(/\D/g, '').length < 10) {
      setError('Enter a valid mobile number');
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
        Stay in the loop
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        Where can we
        <br />
        <span className="soft">reach you?</span>
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        We&apos;ll share order updates and delivery details. No spam, ever.
      </motion.p>

      <motion.div
        className="answer-area"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.14, ease: APPLE_EASE }}
      >
        <label htmlFor="phone" className="sr-only">
          Mobile or WhatsApp number
        </label>
        <input
          ref={inputRef}
          id="phone"
          type="tel"
          inputMode="tel"
          className={`big-input ${error ? 'has-error' : ''}`}
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'phone-error' : 'phone-note'}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) setError('');
          }}
        />
        <div id="phone-note" className="input-note">
          Your WhatsApp or mobile number
        </div>

        <InlineError id="phone-error" message={error} />

        <PrimaryButton type="submit" className="continue">
          <span>That&apos;s me</span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </PrimaryButton>
      </motion.div>

      <BackButton onClick={onBack} />
    </form>
  );
}

