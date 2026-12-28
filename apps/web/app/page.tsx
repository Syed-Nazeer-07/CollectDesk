import type {Metadata} from 'next';
import Link from 'next/link';
import {Check, Minus} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import {ThemeToggle} from '../components/ThemeProvider';
import {CaseRegister, Lifecycle, SectionNav} from '../components/LandingWorkspace';
import './landing.css';

export const metadata:Metadata={
  title:'collectDesk',
  description:'Track overdue invoices, assign follow-ups and check verified receipts in one case history. Explore the CollectDesk workspace with fictional data.'
};

/* Mirrors the API's role rules. "Assigned" means only cases assigned to that operator. */
const permissions:[action:string,creditor:string,admin:string,operator:string][]=[
  ['Create and submit cases','Yes','',''],
  ['Approve, reject or ask for information','','Yes',''],
  ['Assign an operator','','Yes',''],
  ['Add updates and internal notes','','Yes','Assigned'],
  ['Schedule follow-ups','','Yes','Assigned'],
  ['Record, verify and reverse receipts','','Yes',''],
  ['See pending receipts and internal notes','','Yes','Assigned'],
  ['See verified receipts and public updates','Own company','Yes','Assigned'],
  ['Hold, resume or close a case','','Yes','']
];

const faqs=[
  {q:'Does CollectDesk collect money or contact debtors?',a:'No. It is a case management workspace. It does not move money, message debtors, or process real invoices.'},
  {q:'What counts toward recovery?',a:'Only receipts an administrator has verified. A reversal is a separate correction entry, so history is never rewritten.'},
  {q:'Who can create an account?',a:'Public registration creates creditor accounts, using the registration methods enabled for this preview. Administrator and operator accounts are set up separately.'},
  {q:'Does a closed case mean the invoice was paid?',a:'No. Closing ends the case. The ledger still shows how much was verified and how much remains outstanding.'},
  {q:'Is the data on this page real?',a:'No. Every figure, case number and name here is sample data.'}
];

function Access({value}:{value:string}){
  if(!value) return <><Minus className="lp-no" size={16} aria-hidden="true"/><span className="lp-sr">No</span></>;
  return <span className="lp-yes"><Check size={16} aria-hidden="true"/>{value==='Yes'?<span className="lp-sr">Yes</span>:<span>{value}</span>}</span>;
}

export default function LandingPage(){
  return <div className="lp">
    <a href="#main-content" className="workspace-skip">Skip to content</a>

    <header className="lp-side">
      <Link className="lp-brand" href="/" aria-label="CollectDesk home"><BrandMark className="lp-brand-mark"/><span>collect<b>Desk</b></span></Link>
      <SectionNav/>
      <p className="lp-side-note">Preview with sample data. No real payments are processed.</p>
    </header>

    <div className="lp-body">
      <div className="lp-top">
        <ThemeToggle/>
        <Link className="button button-outline" href="/login">Sign in</Link>
        <Link className="button button-primary" href="/login?mode=signup">Create account</Link>
      </div>

      <main id="main-content" tabIndex={-1}>
        <section id="overview" aria-labelledby="landing-title">
          <div className="lp-head lp-hero">
            <h1 id="landing-title">Know what is owed.</h1>
            <p>Give every overdue invoice an owner, follow each case to a decision and count only the money that has been verified.</p>
          </div>
          <CaseRegister/>
        </section>

        <section id="lifecycle" aria-labelledby="lifecycle-title">
          <div className="lp-head"><h2 id="lifecycle-title">One case, seven stages</h2><p>Pick a stage to see who acts and what goes on the record.</p></div>
          <Lifecycle/>
        </section>

        <section id="roles" aria-labelledby="roles-title">
          <div className="lp-head"><h2 id="roles-title">Who can do what</h2><p>Creditors, administrators and case operators each get their own view of the same case.</p></div>
          <div className="lp-panel">
            <table className="lp-table lp-access">
              <thead><tr><th scope="col">Action</th><th scope="col">Creditor</th><th scope="col">Admin</th><th scope="col">Operator</th></tr></thead>
              <tbody>{permissions.map(([action,...who])=><tr key={action}><th scope="row">{action}</th>{who.map((v,i)=><td key={i}><Access value={v}/></td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>

        <section id="questions" aria-labelledby="questions-title">
          <div className="lp-head"><h2 id="questions-title">Before you sign up</h2><p>What this preview does and does not do.</p></div>
          <div className="lp-panel lp-faq">
            {faqs.map((f,i)=><details key={f.q} open={i===0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
          <div className="lp-panel lp-final">
            <div><h2>Try your first case</h2><p>Use a fictional overdue invoice.</p></div>
            <div className="lp-actions">
              <Link className="button button-primary" href="/login?mode=signup">Create a creditor account</Link>
              <Link className="button button-outline" href="/login">Sign in</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <span>© 2026 collectDesk</span>
        <Link href="/forgot-password">Reset password</Link>
        <a href="https://github.com/Syed-Nazeer-07/CollectDesk" target="_blank" rel="noopener noreferrer">GitHub</a>
      </footer>
    </div>
  </div>;
}
