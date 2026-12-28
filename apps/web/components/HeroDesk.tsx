'use client';

import {useEffect, useRef, useState} from 'react';
import {Check, Clock3, Pause, Play, RotateCw, X} from 'lucide-react';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});

const cases = [
  {invoice: 'INV-212', name: 'Northstar Textiles', amount: 180000, days: 47, receipt: 'R-01', paid: 40000, by: 'Bank transfer'},
  {invoice: 'INV-213', name: 'Atlas Logistics', amount: 82000, days: 31, receipt: 'R-02', paid: 54000, by: 'Cheque'},
  {invoice: 'INV-214', name: 'Meridian Foods', amount: 48000, days: 64, receipt: 'R-03', paid: 12000, by: 'UPI'},
  {invoice: 'INV-215', name: 'Pioneer Print', amount: 96000, days: 22, receipt: 'R-04', paid: 96000, by: 'Bank transfer'},
];

type Phase = 'arriving' | 'waiting' | 'verified' | 'rejected';
const DURATION: Record<Phase, number> = {arriving: 900, waiting: 3600, verified: 2800, rejected: 2800};

/** Counts towards the target so a balance change is visible. */
function useRolling(target: number, animate: boolean) {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (!animate || from === target) {current.current = target; setValue(target); return;}
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 800);
      current.current = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, animate]);
  return value;
}

/** A sample verification desk. It calls nothing; it plays by itself and waits while you look. */
export default function HeroDesk() {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // The first paint is a complete waiting receipt, so it reads without motion.
  const [phase, setPhase] = useState<Phase>('waiting');
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [held, setHeld] = useState(false);
  const playing = visible && !paused && !reduced;
  const item = cases[index];
  const counted = phase === 'verified' ? item.paid : 0;
  const outstanding = useRolling(item.amount - counted, !reduced);
  const recovered = useRolling(counted, !reduced);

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

  // One control stops every looping animation on the page.
  useEffect(() => {
    root.current?.closest('.lp')?.setAttribute('data-motion', paused ? 'paused' : 'running');
  }, [paused]);

  const next = () => {setIndex(i => (i + 1) % cases.length); setPhase('arriving');};

  useEffect(() => {
    if (!playing || (phase === 'waiting' && held)) return;
    const timer = setTimeout(() => {
      if (phase === 'arriving') setPhase('waiting');
      else if (phase === 'waiting') setPhase('verified');
      else next();
    }, DURATION[phase]);
    return () => clearTimeout(timer);
  }, [playing, phase, held, index]);

  const decided = phase === 'verified' || phase === 'rejected';

  return (
    <div className="lp-desk" ref={root} data-phase={phase} data-playing={playing} data-held={held}
      role="group" aria-label="Sample receipt verification"
      onPointerEnter={e => {if (e.pointerType === 'mouse') setHeld(true);}}
      onPointerLeave={() => setHeld(false)}>
      <div className="desk-bar">
        <span className="desk-dots" aria-hidden="true"><i/><i/><i/></span>
        <span>Try it: verify or reject the receipt yourself</span>
        <span className="desk-sample">Sample data</span>
        {!reduced && <button type="button" className="desk-motion" onClick={() => setPaused(!paused)}>
          {paused ? <><Play size={12} fill="currentColor"/> Play motion</> : <><Pause size={12} fill="currentColor"/> Pause motion</>}
        </button>}
      </div>

      <div className="desk-grid">
        <div className="desk-queue">
          <p className="desk-label">Overdue invoices</p>
          <ul>
            {cases.map((entry, i) => (
              <li key={entry.invoice} className={i === index ? 'on' : undefined} aria-current={i === index ? 'true' : undefined}>
                <span><b>{entry.name}</b><small>{entry.invoice}</small></span>
                <span className="desk-days">{entry.days} days</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="desk-gate">
          <div className="desk-receipt" key={item.receipt}>
            <div className="desk-receipt-top">
              <b>{phase === 'verified' ? 'Receipt verified' : phase === 'rejected' ? 'Receipt rejected' : 'Verify this receipt?'}</b>
              <span className="desk-tag">{phase === 'verified' ? 'Counted' : phase === 'rejected' ? 'Not counted' : 'Pending'}</span>
            </div>
            <strong>{inr.format(item.paid)}</strong>
            <dl>
              <div><dt>Receipt</dt><dd>{item.receipt}</dd></div>
              <div><dt>Invoice</dt><dd>{item.invoice}</dd></div>
              <div><dt>Paid by</dt><dd>{item.by}</dd></div>
            </dl>
            <div className="desk-actions">
              <button type="button" className="desk-verify" disabled={decided} onClick={() => setPhase('verified')}>
                <Check size={17} aria-hidden="true"/> Verify receipt
              </button>
              <button type="button" className="desk-reject" disabled={decided} onClick={() => setPhase('rejected')}>
                <X size={17} aria-hidden="true"/> Reject receipt
              </button>
            </div>
            <span className="desk-timer" aria-hidden="true"/>
          </div>
        </div>

        <div className="desk-ledger">
          <p className="desk-label">Still outstanding</p>
          <strong className="desk-figure" data-testid="desk-outstanding">{inr.format(outstanding)}</strong>
          <p className="desk-of">of {inr.format(item.amount)}</p>
          <span className="desk-bar-track" aria-hidden="true"><i style={{transform: `scaleX(${recovered / item.amount})`}}/></span>
          <p className="desk-recovered">Verified recovery <b>{inr.format(recovered)}</b></p>
          <ol aria-live="polite">
            <li><Clock3 size={15} aria-hidden="true"/> Invoice overdue by {item.days} days</li>
            <li key={'got' + item.receipt}><Clock3 size={15} aria-hidden="true"/> Receipt {item.receipt} recorded</li>
            {phase === 'verified' && <li className="ok"><Check size={15} aria-hidden="true"/> {inr.format(item.paid)} added to recovery</li>}
            {phase === 'rejected' && <li className="no"><X size={15} aria-hidden="true"/> Nothing added to recovery</li>}
          </ol>
          {decided && !playing && <button type="button" className="desk-next" onClick={() => {setIndex(i => (i + 1) % cases.length); setPhase('waiting');}}>
            <RotateCw size={14} aria-hidden="true"/> Next receipt
          </button>}
        </div>
      </div>
    </div>
  );
}
