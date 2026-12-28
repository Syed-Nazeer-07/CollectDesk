'use client';

import {useEffect, useRef, useState} from 'react';
import {Check} from 'lucide-react';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the previous figure to the next one. Jumps straight there with reduced motion. */
function useCount(target: number, start = target, delay = 0) {
  const [value, setValue] = useState(start);
  const from = useRef(start);
  useEffect(() => {
    if (stillness()) {
      from.current = target;
      setValue(target);
      return;
    }
    let frame = 0;
    const begin = from.current;
    const timer = setTimeout(() => {
      const started = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - started) / 900);
        const next = Math.round((begin + (target - begin) * (1 - Math.pow(1 - t, 3))) / 500) * 500;
        from.current = next;
        setValue(t === 1 ? target : next);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, delay]);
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

export function HeroCase() {
  const owed = useCount(140000, 180000, 700);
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
  return <div className="lp-stage" ref={stage} onPointerMove={lean} onPointerLeave={rest} role="group" aria-label="Sample case">
    <div className="lp-card lp-main-card">
      <div className="lp-row"><b>Northstar Textiles</b><span className="lp-pill lp-green">In progress</span></div>
      <p className="lp-ref">INV-212, 47 days overdue</p>
      <p className="lp-label">Still outstanding</p>
      <strong className="lp-big" data-testid="hero-outstanding">{inr.format(owed)}</strong>
      <div className="lp-meter" aria-hidden="true"><i/></div>
      <dl>
        <div><dt>Invoiced</dt><dd>₹1,80,000</dd></div>
        <div><dt>Verified recovery</dt><dd className="lp-good">₹40,000</dd></div>
        <div><dt>Pending review</dt><dd>₹25,000</dd></div>
      </dl>
    </div>
    <div className="lp-card lp-follow"><p className="lp-label">Next follow-up</p><b>Call accounts team</b><p>Tomorrow, case operator</p></div>
    <div className="lp-toast"><span><Check size={16} aria-hidden="true"/></span><div><b>Receipt R-01 verified</b><p>₹40,000 now counts toward recovery</p></div></div>
  </div>;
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
        <ul>{story.map((s, i) => <li key={s.entry} className={i <= step ? 'lp-on' : undefined} aria-hidden={i > step}>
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
