import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { ALBUMS, formatMoney } from '../constants/albums';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  PrimaryButton,
} from './StepControls';

export default function AlbumSelectionStep({
  selectedAlbum,
  onSelect,
  onNext,
  onBack,
}) {
  const choicesRef = useRef(null);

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

        gsap.from('.choice', {
          opacity: 0,
          y: 18,
          stagger: 0.08,
          duration: 0.55,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      },
      choicesRef
    );

    return () => mm.revert();
  }, []);

  return (
    <div className="step-screen">
      <motion.div
        className="kicker"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0}
      >
        A home for your memories
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        Pick your
        <br />
        <span className="soft">kind of keepsake.</span>
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        Beautiful paper. Thoughtful details. A book that feels just right.
      </motion.p>

      <div
        ref={choicesRef}
        className="choices"
        role="radiogroup"
        aria-label="Choose your photo album"
      >
        {ALBUMS.map((album) => {
          const isChosen = selectedAlbum === album.name;
          return (
            <motion.button
              key={album.name}
              type="button"
              role="radio"
              aria-checked={isChosen}
              className={`choice ${isChosen ? 'chosen' : ''}`}
              onClick={() => onSelect(album)}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.25, ease: APPLE_EASE }}
            >
              <motion.span
                className="check"
                aria-hidden="true"
                animate={{ scale: isChosen ? [0.85, 1.08, 1] : 1 }}
                transition={{ duration: 0.28, ease: APPLE_EASE }}
              >
                ✓
              </motion.span>
              <div className="book" aria-hidden="true">
                m.
              </div>
              <strong>{album.name}</strong>
              <small>{album.details}</small>
              <span className="cost">{formatMoney(album.price)}</span>
            </motion.button>
          );
        })}
      </div>

      <PrimaryButton className="continue" onClick={onNext}>
        <span>Make it {selectedAlbum.toLowerCase()}</span>
        <span className="arrow" aria-hidden="true">
          →
        </span>
      </PrimaryButton>

      <div>
        <BackButton onClick={onBack} />
      </div>
    </div>
  );
}

