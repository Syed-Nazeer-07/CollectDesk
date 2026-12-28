'use client';

import {useEffect, useRef, useState} from 'react';
import {Check, Pause, Play} from 'lucide-react';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the previous figure to the next one. Jumps straight there with reduced motion. */
function useCount(target: number) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (stillness()) {
      from.current = target;
      setValue(target);
      return;
    }
    let frame = 0;
    const begin = from.current;
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 900);
      const next = Math.round((begin + (target - begin) * (1 - Math.pow(1 - t, 3))) / 500) * 500;
      from.current = next;
      setValue(t === 1 ? target : next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

/** Fades sections in as they arrive, and solidifies the navigation once the page moves. */
export function Reveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.lp');
    if (!root) return;
    const onScroll = () => root.classList.toggle('lp-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('lp-in');
        observer.unobserve(entry.target);
      }
    }), {threshold: 0.15});
    if (!stillness()) {
      root.classList.add('lp-anim');
      root.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
      root.classList.remove('lp-anim', 'lp-scrolled');
    };
  }, []);
  return null;
}

const loop = [
  {stage: 'Submitted', tone: 'blue', owed: 180000, verified: '₹0', pending: '₹0', next: 'Waiting for review', who: 'No owner yet', event: 'Invoice submitted', detail: 'INV-212 is in the review queue'},
  {stage: 'Assigned', tone: 'amber', owed: 180000, verified: '₹0', pending: '₹0', next: 'Make first contact', who: 'Case operator', event: 'Operator assigned', detail: 'One person now owns this case'},
  {stage: 'In progress', tone: 'green', owed: 180000, verified: '₹0', pending: '₹0', next: 'Call accounts team', who: 'Tomorrow, case operator', event: 'Payment plan proposed', detail: 'Logged as a public update'},
  {stage: 'Pending review', tone: 'amber', owed: 180000, verified: '₹0', pending: '₹40,000', next: 'Check receipt R-01', who: 'Administrator', event: 'Receipt R-01 recorded', detail: '₹40,000 is not counted yet'},
  {stage: 'Verified', tone: 'green', owed: 140000, verified: '₹40,000', pending: '₹0', next: 'Follow up on the balance', who: 'Case operator', event: 'Receipt R-01 verified', detail: '₹40,000 now counts toward recovery'},
];

/** A sample case that keeps playing from submission to a verified receipt. */
export function HeroCase() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (stillness()) {
      setPlaying(false);
      setStep(loop.length - 1);
    }
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setStep((step + 1) % loop.length), step === loop.length - 1 ? 4200 : 1900);
    return () => clearTimeout(timer);
  }, [step, playing]);
  const now = loop[step];
  const owed = useCount(now.owed);
  const stage = useRef<HTMLDivElement>(null);
  // The cards lean slightly toward the pointer.
  function lean(event: React.PointerEvent) {
    const el = stage.current;
    if (!el || event.pointerType !== 'mouse' || stillness()) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--px', ((event.clientX - box.left) / box.width - .5).toFixed(3));
    el.style.setProperty('--py', ((event.clientY - box.top) / box.height - .5).toFixed(3));
  }
  const rest = () => {
    stage.current?.style.setProperty('--px', '0');
    stage.current?.style.setProperty('--py', '0');
  };
  return <>
    <div className={playing ? 'lp-stage lp-playing' : 'lp-stage'} ref={stage} onPointerMove={lean} onPointerLeave={rest} role="group" aria-label="Sample case">
      <div className="lp-card lp-main-card">
        <div className="lp-row"><b>Northstar Textiles</b><span key={step} className={'lp-pill lp-' + now.tone}>{now.stage}</span></div>
        <p className="lp-ref">INV-212, 47 days overdue</p>
        <p className="lp-label">Still outstanding</p>
        <strong className="lp-big" data-testid="hero-outstanding">{inr.format(owed)}</strong>
        <div className="lp-meter" aria-hidden="true"><i style={{transform: `scaleX(${step === 4 ? .22 : 0})`}}/></div>
        <dl>
          <div><dt>Invoiced</dt><dd>₹1,80,000</dd></div>
          <div><dt>Verified recovery</dt><dd key={now.verified} className="lp-good">{now.verified}</dd></div>
          <div><dt>Pending review</dt><dd key={now.pending}>{now.pending}</dd></div>
        </dl>
      </div>
      <div className="lp-card lp-follow"><p className="lp-label">Next step</p><div key={step} className="lp-swap"><b>{now.next}</b><p>{now.who}</p></div></div>
      <div className="lp-toast"><div key={step} className="lp-swap"><span><Check size={16} aria-hidden="true"/></span><div><b>{now.event}</b><p>{now.detail}</p></div></div></div>
    </div>
    <div className="lp-track">
      <button type="button" className="lp-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the sample case' : 'Play the sample case'}>
        {playing ? <Pause size={16} aria-hidden="true"/> : <Play size={16} aria-hidden="true"/>}
      </button>
      <ol>{loop.map((s, i) => <li key={s.stage} className={i < step ? 'lp-past' : i === step ? 'lp-now' : undefined} aria-current={i === step ? 'step' : undefined}>
        <button type="button" onClick={() => {setStep(i); setPlaying(false);}}><i aria-hidden="true"/>{s.stage}</button>
      </li>)}</ol>
    </div>
  </>;
}

const story = [
  {day: 'Day 0', title: 'It lands as a case', copy: 'The creditor adds the overdue invoice and submits it for review.', status: 'Submitted', tone: 'blue', owed: 180000, entry: 'Invoice submitted', detail: 'By the creditor. ₹1,80,000 overdue.'},
  {day: 'Day 1', title: 'Someone owns it', copy: 'An administrator accepts the case and assigns a named operator.', status: 'Accepted', tone: 'amber', owed: 180000, entry: 'Accepted and assigned', detail: 'One operator is now responsible.'},
  {day: 'Day 6', title: 'Every follow-up is logged', copy: 'Public updates reach the creditor. Internal notes stay with the team.', status: 'In progress', tone: 'green', owed: 180000, entry: 'Payment plan proposed', detail: 'Public update. The creditor can see it.'},
  {day: 'Day 11', title: 'Money is recorded', copy: 'A receipt is entered, but it does not count until someone has checked it.', status: 'Pending review', tone: 'amber', owed: 180000, entry: 'Receipt R-01, ₹40,000', detail: 'Recorded, waiting for verification.'},
  {day: 'Day 12', title: 'Then the total moves', copy: 'Once verified, the receipt reduces what is owed and stays on the record.', status: 'Verified', tone: 'green', owed: 140000, entry: 'Receipt R-01 verified', detail: '₹1,40,000 still outstanding.'},
];

/** One invoice told in five steps; the case history beside it grows as you scroll. */
export function Story() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const update = () => {
      let next = 0;
      list.current?.querySelectorAll('li').forEach((li, i) => {
        if (li.getBoundingClientRect().top < window.innerHeight * .55) next = i;
      });
      setStep(next);
    };
    update();
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  const owed = useCount(story[step].owed);
  return <div className="lp-story">
    <ol className="lp-steps" ref={list} style={{'--done': step / (story.length - 1)} as React.CSSProperties}>
      {story.map((s, i) => <li key={s.title} className={i <= step ? 'lp-on' : undefined}>
        <span className="lp-day">{s.day}</span><h3>{s.title}</h3><p>{s.copy}</p>
        <div className="lp-card lp-inline"><b>{s.entry}</b><p>{s.detail}</p></div>
      </li>)}
    </ol>
    <div className="lp-history-wrap">
      <div className="lp-card lp-history">
        <div className="lp-row"><b>INV-212 case history</b><span key={step} className={'lp-pill lp-' + story[step].tone}>{story[step].status}</span></div>
        <p className="lp-label">Still outstanding</p>
        <strong className="lp-big">{inr.format(owed)}</strong>
        <ul>{story.map((s, i) => <li key={s.entry} className={i > step ? undefined : i === step ? 'lp-on lp-current' : 'lp-on'} aria-hidden={i > step}>
          <div><span className={'lp-dot lp-' + s.tone} aria-hidden="true"/><div><b>{s.entry}</b><p>{s.detail}</p></div><small>{s.day}</small></div>
        </li>)}</ul>
      </div>
    </div>
  </div>;
}

/** Shows that internal notes are hidden from the creditor. */
export function NotesView() {
  const [team, setTeam] = useState(true);
  return <div className="lp-card lp-mini">
    <div className="lp-switch" role="group" aria-label="Preview as">
      <button type="button" aria-pressed={team} onClick={() => setTeam(true)}>Team view</button>
      <button type="button" aria-pressed={!team} onClick={() => setTeam(false)}>Creditor view</button>
    </div>
    <p className="lp-note-line"><b>Public:</b> Payment plan proposed</p>
    <p className={team ? 'lp-note-line lp-internal' : 'lp-note-line lp-internal lp-gone'} aria-hidden={!team}><b>Internal:</b> Debtor asked for 30 days</p>
  </div>;
}
