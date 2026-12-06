import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { MEMORY_PHOTOS } from '../constants/albums';
import { PrimaryButton } from './StepControls';

export default function WelcomeScreen({ onStart }) {
  const containerRef = useRef(null);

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

        const timeline = gsap.timeline({
          defaults: { ease: 'power3.out' },
        });

        timeline
          .from('.hero-kicker', {
            opacity: 0,
            y: 18,
            duration: 0.55,
            clearProps: 'transform,opacity',
          })
          .from(
            '.hero-title',
            {
              opacity: 0,
              y: 30,
              duration: 0.8,
              clearProps: 'transform,opacity',
            },
            '-=0.38'
          )
          .from(
            '.hero-sub',
            {
              opacity: 0,
              y: 18,
              duration: 0.6,
              clearProps: 'transform,opacity',
            },
            '-=0.52'
          )
          .from(
            '.memory-card',
            {
              opacity: 0,
              y: 35,
              rotation: 0,
              scale: 0.94,
              stagger: 0.12,
              duration: 0.7,
              clearProps: 'transform,opacity',
            },
            '-=0.4'
          )
          .from(
            '.hero-cta',
            {
              opacity: 0,
              y: 12,
              duration: 0.5,
              clearProps: 'transform,opacity',
            },
            '-=0.25'
          );
      },
      containerRef
    );

    return () => mm.revert();
  }, []);

  return (
    <div ref={containerRef} className="step-screen">
      <div className="kicker hero-kicker">
        A little something, made just for you
      </div>

      <h1 className="headline hero-title">
        Your memories
        <br />
        <span className="soft">deserve more.</span>
      </h1>

      <p className="sub hero-sub">
        Let&apos;s turn your favorite moments into a beautiful photo album
        you&apos;ll hold onto for years.
      </p>

      <div className="scene" aria-label="Sample memory photo cards">
        {MEMORY_PHOTOS.map((photo) => (
          <div className="memory-card" key={photo.src}>
            <img src={photo.src} alt={photo.alt} loading="eager" />
          </div>
        ))}
      </div>

      <div className="start hero-cta">
        <PrimaryButton id="start" onClick={onStart}>
          <span>Let&apos;s make your album</span>
          <span className="arrow" aria-hidden="true">
            ↗
          </span>
        </PrimaryButton>
        <div className="micro">Just a few steps · About 2 minutes</div>
      </div>
    </div>
  );
}

