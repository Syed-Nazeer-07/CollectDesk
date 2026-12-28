'use client';

import {useState} from 'react';
import {ChevronRight, CircleCheck, Clock3, FileText, RotateCcw} from 'lucide-react';
import BrandMark from './BrandMark';

const cases = [
  {name: 'Northstar Textiles', invoice: 'INV-212', amount: 180000, verified: 40000, pending: 25000, reversed: 5000},
  {name: 'Atlas Logistics', invoice: 'INV-213', amount: 82000, verified: 54000, pending: 0, reversed: 0},
  {name: 'Meridian Foods', invoice: 'INV-214', amount: 48000, verified: 0, pending: 12000, reversed: 0},
  {name: 'Pioneer Print', invoice: 'INV-215', amount: 96000, verified: 96000, pending: 0, reversed: 0},
];

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const recovered = (item: typeof cases[number]) => item.verified - item.reversed;

export default function CasePreview() {
  const [selected, setSelected] = useState(0);
  const item = cases[selected];
  const net = recovered(item);
  const percent = Math.round(net / item.amount * 100);
  return (
    <div className="lp-dash" role="group" aria-label="Interactive sample workspace">
      <div className="sample-bar">
        <BrandMark/><strong>collectDesk</strong><span aria-hidden="true">/</span><span>Case register</span>
        <small>Sample data</small>
      </div>
      <div className="sample-grid">
        <div className="sample-list">
          <div className="sample-head"><h2>Invoice cases</h2><span>Outstanding</span></div>
          {cases.map((entry, i) => (
            <button type="button" key={entry.invoice} aria-pressed={selected === i}
              onClick={() => setSelected(i)} aria-controls="sample-ledger" aria-label={entry.name + ' ' + entry.invoice + ', outstanding ' + inr.format(entry.amount - recovered(entry))}>
              <FileText aria-hidden="true" size={18}/>
              <span>{entry.name}<small>{entry.invoice}</small></span>
              <strong>{inr.format(entry.amount - recovered(entry))}</strong>
              <ChevronRight aria-hidden="true" size={16}/>
            </button>
          ))}
        </div>
        <div className="sample-detail" id="sample-ledger" aria-live="polite" aria-atomic="true">
          <div className="sample-head"><h2>Recovery ledger</h2><span key={item.invoice}>{item.invoice}</span></div>
          <div className="sample-summary">
            <div className="sample-gauge">
              <svg viewBox="0 0 80 80" aria-hidden="true">
                <circle cx="40" cy="40" r="35"/>
                <circle cx="40" cy="40" r="35" pathLength="100" strokeDasharray={net / item.amount * 100 + ' 100'}/>
              </svg>
              {percent}%
            </div>
            <div><span>Net recovered</span><strong key={item.invoice}>{inr.format(net)}</strong>of {inr.format(item.amount)}</div>
          </div>
          <div className="sample-line"><CircleCheck size={16} aria-hidden="true"/>Verified receipts<b key={item.invoice}>{inr.format(item.verified)}</b></div>
          <div className="sample-line"><RotateCcw size={16} aria-hidden="true"/>Reversals<b key={item.invoice}>{inr.format(0 - item.reversed)}</b></div>
          <div className="sample-line"><Clock3 size={16} aria-hidden="true"/>Pending review<b key={item.invoice}>{inr.format(item.pending)}</b></div>
        </div>
      </div>
    </div>
  );
}
