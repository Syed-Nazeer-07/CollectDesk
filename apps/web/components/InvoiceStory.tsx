'use client';

import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {Check, Pause, Play} from 'lucide-react';

const steps = ['Intake', 'Review', 'Verified'];

export default function InvoiceStory() {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const playing = visible && !paused && !reduced;

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener('change', sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.1), {
      threshold: 0.1,
      rootMargin: '-64px 0px 0px',
    });
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
    };
  }, []);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !playing) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty('--tilt', `rotateX(${-y * 14}deg) rotateY(${x * 18}deg)`);
  }

  return (
    <div className="invoice-story" ref={root} data-step={step} data-playing={playing}
      role="group" aria-label="Sample invoice walkthrough">
      <div className="file-scene" aria-hidden="true" onPointerMove={tilt}
        onPointerLeave={e => e.currentTarget.style.removeProperty('--tilt')}>
        <div className="file-shadow"/>
        <div className="file-tilt">
          <div className="file-stack">
            <div className="file-back"/>
            <div className="file-paper paper-left"><i/><i/><i/><i/></div>
            <div className="file-paper paper-right"><i/><i/><i/><i/></div>
            <div className="file-paper paper-main">
              <div className="invoice-code"><b>INV-212</b><span className="invoice-bars"/></div>
              <strong>₹1,80,000</strong>
              <div className="invoice-name">Northstar Textiles</div>
              <div className="invoice-receipt">Receipt R-01 <b>₹40,000</b></div>
              <div className="invoice-stamp"><Check/> Verified</div>
              <div className="invoice-scan"/>
            </div>
            <div className="file-front">
              <svg className="file-lines" viewBox="0 0 460 210" preserveAspectRatio="none">
                {Array.from({length: 22}, (_, i) => (
                  <path key={i} d={`M-5 ${74+i*3} C130 ${-12+i*7} 300 ${288-i*6} 465 ${42+i*3}`}/>
                ))}
              </svg>
              <div className="file-logo">
                <svg viewBox="0 0 48 48" fill="currentColor">
                  <path d="M23 12h-3a12 12 0 0 0 0 24h3v-5h-3a7 7 0 0 1 0-14h3zM27 12h3a12 12 0 0 1 0 24h-3v-5h3a7 7 0 0 0 0-14h-3zM20 22h10v4H20z"/>
                </svg>
              </div>
              <span>CC-1050</span>
            </div>
          </div>
        </div>
      </div>
      <div className="file-player" role="group" aria-label="Sample receipt R-01 for ₹40,000 on invoice INV-212">
        {!reduced && <button type="button" className="file-toggle"
          aria-label={paused ? 'Play invoice walkthrough' : 'Pause invoice walkthrough'}
          onClick={() => setPaused(!paused)}>
          {paused ? <Play size={13} fill="currentColor"/> : <Pause size={13} fill="currentColor"/>}
        </button>}
        {steps.map((label, index) => (
          <button key={label} type="button" aria-pressed={index === step}
            onClick={() => {setStep(index); setPaused(true)}}>
            {label}
            {index === step && <i onAnimationEnd={() => {if (playing) setStep(s => (s + 1) % steps.length)}}/>}
          </button>
        ))}
      </div>
    </div>
  );
}
