'use client';

import {useEffect, useState} from 'react';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});

/* Fictional sample cases. Recovery counts verified receipts less reversals. */
const cases = [
  {name: 'Northstar Textiles', invoice: 'INV-212', status: 'in_progress', label: 'In progress', amount: 180000, verified: 40000, pending: 25000, reversed: 5000},
  {name: 'Atlas Logistics', invoice: 'INV-213', status: 'in_progress', label: 'In progress', amount: 82000, verified: 54000, pending: 0, reversed: 0},
  {name: 'Meridian Foods', invoice: 'INV-214', status: 'accepted', label: 'Accepted', amount: 48000, verified: 0, pending: 12000, reversed: 0},
  {name: 'Pioneer Print', invoice: 'INV-215', status: 'closed', label: 'Closed', amount: 96000, verified: 96000, pending: 0, reversed: 0},
];
const recovered = (c: typeof cases[number]) => c.verified - c.reversed;
const sum = (f: (c: typeof cases[number]) => number) => cases.reduce((total, c) => total + f(c), 0);

const metrics = [
  ['Outstanding balance', sum(c => c.amount - recovered(c)), 'Invoiced less verified recovery'],
  ['Verified recovered', sum(recovered), 'Verified receipts less reversals'],
  ['Pending review', sum(c => c.pending), 'Recorded, not yet counted'],
  ['Invoiced', sum(c => c.amount), 'Across four sample cases'],
] as const;

export function CaseRegister() {
  const [selected, setSelected] = useState(0);
  const item = cases[selected];
  const net = recovered(item);
  return <div id="demo" className="lp-demo" role="group" aria-label="Sample case register">
    <dl className="lp-metrics">
      {metrics.map(([label, value, note]) => <div key={label}>
        <dt>{label}</dt><dd>{inr.format(value)}</dd><dd className="lp-metric-note">{note}</dd>
      </div>)}
    </dl>
    <div className="lp-workspace">
      <div className="lp-panel">
        <div className="lp-panel-head"><h2>Case register</h2><span>Sample data, administrator view</span></div>
        <table className="lp-table">
          <thead><tr><th scope="col">Debtor / invoice</th><th scope="col" className="lp-wide">Status</th><th scope="col" className="lp-wide">Amount</th><th scope="col">Outstanding</th></tr></thead>
          <tbody>{cases.map((c, i) => <tr key={c.invoice} className={i === selected ? 'lp-selected' : undefined}>
            <th scope="row">
              <button type="button" aria-pressed={i === selected} aria-controls="lp-ledger" onClick={() => setSelected(i)}>
                <b>{c.name}</b><small>{c.invoice}</small>
              </button>
            </th>
            <td className="lp-wide"><span className={'status status-' + c.status}><i className="status-dot"/>{c.label}</span></td>
            <td className="lp-wide">{inr.format(c.amount)}</td>
            <td className="lp-owed">{inr.format(c.amount - recovered(c))}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="lp-panel" id="lp-ledger" aria-live="polite" aria-atomic="true">
        <div className="lp-panel-head"><h2>Recovery ledger</h2><span>{item.invoice}</span></div>
        <div className="lp-recovered">
          <span>Net recovered</span><strong>{inr.format(net)}</strong><small>of {inr.format(item.amount)}</small>
          <div className="lp-meter" aria-hidden="true"><i style={{width: net / item.amount * 100 + '%'}}/></div>
        </div>
        <dl className="lp-lines">
          <div><dt>Verified receipts</dt><dd>{inr.format(item.verified)}</dd></div>
          <div><dt>Reversals</dt><dd>{inr.format(0 - item.reversed)}</dd></div>
          <div><dt>Pending review, not counted</dt><dd>{inr.format(item.pending)}</dd></div>
        </dl>
      </div>
    </div>
  </div>;
}

const stages = [
  {name: 'Draft', who: 'Creditor', status: 'draft', title: 'Prepare the case', copy: 'Create a case from an overdue invoice. It stays editable until you submit it.', rows: [['Invoice', 'INV-212'], ['Amount due', '₹1,80,000'], ['Days overdue', '47']]},
  {name: 'Submitted', who: 'Creditor', status: 'submitted', title: 'Send it for review', copy: 'The case joins the administrators’ queue and you can follow it from there.', rows: [['Submitted by', 'Creditor'], ['Waiting on', 'Administrator review']]},
  {name: 'Review', who: 'Administrator', status: 'submitted', title: 'Check the request', copy: 'An administrator approves the case, rejects it or asks for more information.', rows: [['Documents', 'Checked'], ['Possible decisions', 'Approve, reject, request information']]},
  {name: 'Assigned', who: 'Administrator', status: 'accepted', title: 'Give it one owner', copy: 'A named operator takes the case. Operators only see cases assigned to them.', rows: [['Assigned to', 'Case operator'], ['Creditor notified', 'Yes']]},
  {name: 'Progress', who: 'Case operator', status: 'in_progress', title: 'Record what happens', copy: 'Public updates reach the creditor. Internal notes stay with staff.', rows: [['Public update', 'Payment plan proposed'], ['Internal note', 'Debtor asked for 30 days']]},
  {name: 'Reconciliation', who: 'Administrator', status: 'recorded', title: 'Verify the receipts', copy: 'Only verified receipts move the total. A correction is added as a reversal.', rows: [['Receipt R-01', '+ ₹40,000, verified'], ['Receipt R-02', '₹25,000, pending'], ['Reversal R-03', '− ₹5,000'], ['Net verified recovery', '₹35,000']]},
  {name: 'Closed', who: 'Administrator', status: 'closed', title: 'Close with the full record', copy: 'Closing ends the case. The unpaid balance and every entry remain on file.', rows: [['Invoice amount', '₹1,80,000'], ['Net verified recovery', '₹35,000'], ['Balance not recovered', '₹1,45,000']]},
];

export function Lifecycle() {
  const [current, setCurrent] = useState(0);
  const stage = stages[current];
  return <div className="lp-panel">
    <div className="lp-stages" role="group" aria-label="Case stages">
      {stages.map((s, i) => <button type="button" key={s.name} aria-pressed={i === current} className={i < current ? 'lp-done' : undefined} aria-controls="lp-stage" onClick={() => setCurrent(i)}>{s.name}</button>)}
    </div>
    <div className="lp-stage" id="lp-stage" aria-live="polite">
      <div>
        <span className={'status status-' + stage.status}><i className="status-dot"/>{stage.name}</span>
        <h3>{stage.title}</h3><p>{stage.copy}</p><p className="lp-who">Done by: <b>{stage.who}</b></p>
      </div>
      <dl className="lp-lines">{stage.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  </div>;
}

const sections = [['overview', 'Overview'], ['lifecycle', 'Lifecycle'], ['roles', 'Roles'], ['questions', 'Questions']] as const;

/** Section links that mirror the workspace sidebar; the one in view is marked. */
export function SectionNav() {
  const [active, setActive] = useState<string>('overview');
  useEffect(() => {
    const update = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let next: string = sections[0][0];
      for (const [id] of sections) {
        const top = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
        if (atEnd || top < window.innerHeight / 3) next = id;
      }
      setActive(next);
    };
    update();
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return <nav className="lp-nav" aria-label="Main navigation">
    {sections.map(([id, label]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>{label}</a>)}
  </nav>;
}
