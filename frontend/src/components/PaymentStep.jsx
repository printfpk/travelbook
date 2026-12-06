import { useState } from 'react';
import { motion } from 'framer-motion';
import qrImage from '../qr.jpg';
import { formatMoney } from '../constants/albums';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  InlineError,
  PrimaryButton,
} from './StepControls';

const UPI_ID = import.meta.env.VITE_UPI_ID || '9090578237@slc';
const UPI_QR_URL = import.meta.env.VITE_UPI_QR_URL || qrImage;
const ASSISTANCE_PHONE = '7978239590';

export default function PaymentStep({
  album,
  price,
  proof,
  submitting,
  submitStatus,
  submitError,
  onSelectProof,
  onPlaceOrder,
  onBack,
}) {
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image screenshot of your payment.');
      return;
    }
    setError('');
    onSelectProof(file);
  };

  const handleSubmit = () => {
    if (!proof) {
      setError('Please upload your payment screenshot.');
      return;
    }
    setError('');
    onPlaceOrder();
  };

  const combinedError = error || submitError;

  return (
    <div className="step-screen">
      <motion.div
        className="kicker"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0}
      >
        One last little thing
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        Make it official.
        <br />
        <span className="soft">Then it&apos;s all ours.</span>
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        Pay securely with UPI, then attach your payment confirmation.
      </motion.p>

      <motion.div
        className="answer-area"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.14, ease: APPLE_EASE }}
      >
        <div className="payment-box">
          <div className="payment-row">
            <div className="qr">
              <img src={UPI_QR_URL} alt={`UPI QR code for ${UPI_ID}`} />
            </div>
            <div>
              <strong>Scan &amp; pay</strong>
              <p>
                Google Pay · PhonePe · Paytm
                <br />
                Use any UPI app
              </p>
              <span className="upi">{UPI_ID}</span>
            </div>
          </div>

          <div className="summaryline">
            <span>{album} album × 1</span>
            <b>{formatMoney(price)}</b>
          </div>

          <div className={`proof ${error ? 'has-error' : ''}`}>
            <span id="prooflabel">
              {proof ? proof.name : 'Payment screenshot *'}
            </span>
            <label htmlFor="proof">
              {proof ? 'Change' : 'Upload'} ↗
              <input
                id="proof"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <div className="assist-note">
            For any assistance, call or WhatsApp{' '}
            <a href={`tel:${ASSISTANCE_PHONE}`}>{ASSISTANCE_PHONE}</a>
          </div>
        </div>

        <InlineError id="payment-error" message={combinedError} />

        <PrimaryButton
          className="continue"
          onClick={handleSubmit}
          disabled={submitting}
        >
          <span>
            {submitting
              ? submitStatus || 'Placing your order...'
              : 'Place my order'}
          </span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </PrimaryButton>

        <div className="input-note">
          Order total · {formatMoney(price)} · Delivery confirmed separately
        </div>
      </motion.div>

      <BackButton onClick={onBack} />
    </div>
  );
}

