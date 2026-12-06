import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  InlineError,
  PrimaryButton,
} from './StepControls';

const REQUIRED_FIELDS = [
  { key: 'address', label: 'house number, street and area' },
  { key: 'city', label: 'city' },
  { key: 'state', label: 'state' },
  { key: 'pin', label: 'PIN code' },
];

export default function AddressStep({ data, onUpdate, onNext, onBack }) {
  const addressRef = useRef(null);
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      addressRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  const handleFieldChange = (field, value) => {
    onUpdate({ [field]: value });
    if (errorField === field || error) {
      setError('');
      setErrorField('');
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();

    for (const { key, label } of REQUIRED_FIELDS) {
      const val = (data[key] || '').trim();
      if (!val) {
        setError(`Please complete ${label}.`);
        setErrorField(key);
        document.getElementById(key)?.focus();
        return;
      }
    }

    const pinDigits = (data.pin || '').trim().replace(/\D/g, '');
    if (pinDigits.length < 5) {
      setError('Please enter a valid PIN code.');
      setErrorField('pin');
      document.getElementById('pin')?.focus();
      return;
    }

    const trimmedEmail = (data.email || '').trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address or leave it blank.');
      setErrorField('email');
      document.getElementById('email')?.focus();
      return;
    }

    onUpdate({
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      pin: data.pin.trim(),
      email: trimmedEmail,
      note: (data.note || '').trim(),
    });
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
        Almost there
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        Where should your
        <br />
        <span className="soft">memories arrive?</span>
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        We&apos;ll carefully pack your album and send it right to your doorstep.
      </motion.p>

      <motion.div
        className="answer-area"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.14, ease: APPLE_EASE }}
      >
        <div className="address-fields">
          <label htmlFor="address" className="sr-only">
            House, street and area
          </label>
          <input
            ref={addressRef}
            className={`wide ${errorField === 'address' ? 'has-error' : ''}`}
            id="address"
            autoComplete="street-address"
            placeholder="House, street and area"
            value={data.address}
            onChange={(e) => handleFieldChange('address', e.target.value)}
          />

          <label htmlFor="city" className="sr-only">
            City
          </label>
          <input
            id="city"
            className={errorField === 'city' ? 'has-error' : ''}
            autoComplete="address-level2"
            placeholder="City"
            value={data.city}
            onChange={(e) => handleFieldChange('city', e.target.value)}
          />

          <label htmlFor="state" className="sr-only">
            State
          </label>
          <input
            id="state"
            className={errorField === 'state' ? 'has-error' : ''}
            autoComplete="address-level1"
            placeholder="State"
            value={data.state}
            onChange={(e) => handleFieldChange('state', e.target.value)}
          />

          <label htmlFor="pin" className="sr-only">
            PIN code
          </label>
          <input
            id="pin"
            className={errorField === 'pin' ? 'has-error' : ''}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="PIN code"
            value={data.pin}
            onChange={(e) => handleFieldChange('pin', e.target.value)}
          />

          <label htmlFor="email" className="sr-only">
            Email (optional)
          </label>
          <input
            id="email"
            type="email"
            className={errorField === 'email' ? 'has-error' : ''}
            autoComplete="email"
            placeholder="Email (optional)"
            value={data.email}
            onChange={(e) => handleFieldChange('email', e.target.value)}
          />

          <label htmlFor="note" className="sr-only">
            Special instructions (optional)
          </label>
          <textarea
            className="wide"
            id="note"
            placeholder="Any special notes? (optional)"
            value={data.note}
            onChange={(e) => handleFieldChange('note', e.target.value)}
          />
        </div>

        <InlineError id="address-error" message={error} />

        <PrimaryButton type="submit" className="continue">
          <span>Continue to payment</span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </PrimaryButton>
      </motion.div>

      <BackButton onClick={onBack} />
    </form>
  );
}

