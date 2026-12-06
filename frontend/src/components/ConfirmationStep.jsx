import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { formatMoney } from '../constants/albums';
import { APPLE_EASE, PrimaryButton } from './StepControls';

export default function ConfirmationStep({
  name,
  album,
  photoCount,
  price,
  city,
  state,
  orderResult,
  onRestart,
}) {
  const markRef = useRef(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      {
        reduceMotion: '(prefers-reduced-motion: reduce)',
        normal: '(prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { reduceMotion } = context.conditions;
        if (reduceMotion) return;

        gsap.fromTo(
          markRef.current,
          { opacity: 0, scale: 0.65 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.55,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    );

    return () => mm.revert();
  }, []);

  const statusNote = orderResult?.persisted
    ? `Order ${orderResult.orderNumber} received · Storage: ${orderResult.storageProvider} · Payment verification pending.`
    : orderResult?.missingConfigMessage ||
      'Preview mode — configure MONGODB_URI and image storage to persist orders.';

  return (
    <div className="step-screen">
      <div ref={markRef} className="success-mark" aria-hidden="true">
        ✓
      </div>

      <div className="kicker">A new memory in the making</div>

      <h1 className="headline">
        Thank you, {name}.
        <br />
        <span className="soft">This is going to be lovely.</span>
      </h1>

      <p className="sub">
        Your order details are ready. Our team will verify your payment and get
        in touch soon.
      </p>

      <motion.div
        className="payment-box"
        style={{ marginTop: 32, textAlign: 'center' }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.12, ease: APPLE_EASE }}
      >
        <strong>{album} Photo Album</strong>
        <div className="summaryline">
          <span>
            {photoCount} {photoCount === 1 ? 'photo' : 'photos'} selected
          </span>
          <b>{formatMoney(price)}</b>
        </div>
        <p
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            marginTop: 18,
            marginBottom: 0,
          }}
        >
          Delivery to {city}, {state}
        </p>
      </motion.div>

      <PrimaryButton
        id="restart"
        className="continue"
        onClick={onRestart}
      >
        <span>Back to moments</span>
        <span className="arrow" aria-hidden="true">
          ↗
        </span>
      </PrimaryButton>

      <p className="input-note">{statusNote}</p>
    </div>
  );
}

