import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function ProgressIndicator({ currentStep, totalSteps }) {
  const barRef = useRef(null);
  const progressPercent = (currentStep / (totalSteps - 1)) * 100;

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      {
        reduceMotion: '(prefers-reduced-motion: reduce)',
        normal: '(prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { reduceMotion } = context.conditions;
        gsap.to(barRef.current, {
          width: `${progressPercent}%`,
          duration: reduceMotion ? 0 : 0.55,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    );

    return () => mm.revert();
  }, [progressPercent]);

  const stepLabel =
    currentStep === 0
      ? 'A little beginning'
      : currentStep >= totalSteps - 1
        ? 'All set'
        : `Step ${currentStep} of 6`;

  return (
    <header className="top">
      <div className="logo">
        <span className="logo-icon" aria-hidden="true">
          m
        </span>
        <span>moments</span>
      </div>

      <div className="top-right" aria-live="polite">
        <span id="stepCount">{stepLabel}</span>
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Order progress"
        >
          <span ref={barRef} className="progress-bar" id="progress" />
        </div>
      </div>
    </header>
  );
}

