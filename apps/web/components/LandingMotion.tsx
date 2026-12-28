'use client';

import {useEffect, useRef, useState} from 'react';
import {BadgeCheck, FileText, LockKeyhole, Menu, Pause, Play, X, Send, UserCheck, Clock3, MessageSquare} from 'lucide-react';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the previous figure to the next one. Jumps straight there with reduced motion. */
function useCount(target: number) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (stillness() || from.current === target) {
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

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!toggle.current?.parentElement?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return <div className="lp-mobile">
    <button type="button" ref={toggle} aria-label="Navigation menu" aria-controls="lp-menu"
      aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? <X/> : <Menu/>}
    </button>
    <nav id="lp-menu" hidden={!open} aria-label="Mobile navigation" onClick={() => setOpen(false)}>
      <a href="#story">How it works</a>
      <a href="#roles">Roles</a>
      <a href="#questions">Questions</a>
      <a href="/login?mode=signup">Create account</a>
    </nav>
  </div>;
}

const loop = [
  {stage: 'Submitted', owed: 180000, verified: '₹0', pending: '₹0', next: 'Waiting for review', who: 'No owner yet', event: 'Invoice submitted', detail: 'INV-212 is in the review queue'},
  {stage: 'Assigned', owed: 180000, verified: '₹0', pending: '₹0', next: 'Plan first follow-up', who: 'Case operator', event: 'Operator assigned', detail: 'A case operator now owns this case'},
  {stage: 'In progress', owed: 180000, verified: '₹0', pending: '₹0', next: 'Review payment plan', who: 'Case operator', event: 'Payment plan proposed', detail: 'Logged as a public update'},
  {stage: 'Pending review', owed: 180000, verified: '₹0', pending: '₹40,000', next: 'Check receipt R-01', who: 'Administrator', event: 'Receipt R-01 recorded', detail: '₹40,000 is not counted yet'},
  {stage: 'Verified', owed: 140000, verified: '₹40,000', pending: '₹0', next: 'Follow up on the balance', who: 'Case operator', event: 'Receipt R-01 verified', detail: '₹40,000 now counts toward recovery'},
];

/** A sample case that keeps playing from submission to a verified receipt. */
export function HeroCase() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (stillness()) setStep(loop.length - 1);
    else setPlaying(true);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setStep((step + 1) % loop.length), step === loop.length - 1 ? 4200 : 1900);
    return () => clearTimeout(timer);
  }, [step, playing]);
  const now = loop[step];
  const owed = useCount(now.owed);
  const Icon = [Send, UserCheck, MessageSquare, Clock3, BadgeCheck][step];
  return <>
    <div className="lp-stage" role="group" aria-label="Sample case">
      <div className="lp-file">
        <div className="lp-tab"><FileText aria-hidden="true" size="1.18em"/> INV-212</div>
        <div className="lp-page-back"/>
        <div className="lp-paper">
          <div className="lp-clip" aria-hidden="true"/>
          <div className="lp-client">
            <svg viewBox="0 0 40 40" width="1.6em" height="1.6em" aria-hidden="true">
              {[0,45,90,135].map(angle => <path key={angle} transform={`rotate(${angle} 20 20)`} d="M20 0 24 20 20 40 16 20Z" fill="currentColor"/>)}
            </svg>
            Northstar Textiles
          </div>
          <div className="lp-paper-row">
            <div>Outstanding balance<strong data-testid="hero-outstanding">{inr.format(owed)}</strong></div>
            <span>47 days overdue</span>
          </div>
          <dl>
            <div><dt>Invoice amount</dt><dd>₹1,80,000</dd></div>
            <div><dt>Pending review</dt><dd>{now.pending}</dd></div>
            <div><dt>Verified recovery</dt><dd>{now.verified}</dd></div>
          </dl>
        </div>
        <div className="lp-pocket">
          <div key={step} className="lp-event">
            <Icon size="1.55em" aria-hidden="true"/>
            <div><b>{now.event}</b><p>{now.detail}</p></div>
          </div>
          <div className="lp-barcode" aria-hidden="true"/>
        </div>
      </div>
    </div>
    <div className="lp-track">
      <button type="button" className="lp-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the sample case' : 'Play the sample case'}>
        {playing ? <Pause size={14} fill="currentColor" aria-hidden="true"/> : <Play size={14} fill="currentColor" aria-hidden="true"/>}
      </button>
      <div className="lp-caption">
        <b>Sample case</b>
        <span>{now.next} · {now.who}</span>
      </div>
      <ol aria-label="Case stages">{loop.map((s, i) => <li key={s.stage} className={i < step ? 'lp-past' : i === step ? 'lp-now' : undefined}>
        <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => {setStep(i); setPlaying(false);}}>
          <i aria-hidden="true"/>{s.stage}
        </button>
      </li>)}</ol>
    </div>
  </>;
}

const story = [
  {day: 'Day 0', title: 'Submit the invoice', copy: 'The creditor adds the overdue invoice and submits it for review.', status: 'Submitted', tone: 'blue', owed: 180000, entry: 'Invoice submitted', detail: '₹1,80,000 overdue.'},
  {day: 'Day 1', title: 'Assign an operator', copy: 'An administrator accepts the case and assigns a named operator.', status: 'Accepted', tone: 'amber', owed: 180000, entry: 'Accepted and assigned', detail: 'One operator is now responsible.'},
  {day: 'Day 6', title: 'Log the follow-up', copy: 'Public updates reach the creditor. Internal notes stay with the team.', status: 'In progress', tone: 'green', owed: 180000, entry: 'Payment plan proposed', detail: 'Public update. The creditor can see it.'},
  {day: 'Day 11', title: 'Record a receipt', copy: 'A receipt is entered, but it does not count until someone has checked it.', status: 'Pending review', tone: 'amber', owed: 180000, entry: 'Receipt R-01, ₹40,000', detail: 'Recorded, waiting for verification.'},
  {day: 'Day 12', title: 'Verify the receipt', copy: 'Once verified, the receipt reduces what is owed and stays on the record.', status: 'Verified', tone: 'green', owed: 140000, entry: 'Receipt R-01 verified', detail: '₹1,40,000 still outstanding.'},
];

/** One invoice told in five steps; the case history beside it grows as you scroll. */
export function Story() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const update = () => {
      let next = 0;
      list.current?.querySelectorAll('li').forEach((li, i) => {
        if (li.getBoundingClientRect().top < window.innerHeight * .5) next = i;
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
    <ol className="lp-steps" ref={list}>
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
  return <div className="lp-card lp-notes">
    <div className="lp-switch" role="group" aria-label="Preview as">
      <button type="button" aria-pressed={team} onClick={() => setTeam(true)}>Team view</button>
      <button type="button" aria-pressed={!team} onClick={() => setTeam(false)}>Creditor view</button>
    </div>
    <div className="lp-note"><MessageSquare aria-hidden="true" size={19}/><div><b>Shared update</b><p>Payment plan proposed</p></div></div>
    <div className="lp-note lp-internal" aria-hidden={!team}><LockKeyhole aria-hidden="true" size={19}/><div><b>Internal note</b><p>Debtor requested a 30-day extension</p></div></div>
    {!team && <p className="lp-hidden-note" role="status">Only shared updates are visible here.</p>}
  </div>;
}
