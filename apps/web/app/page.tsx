import type {Metadata} from 'next';
import {ArrowRight, ArrowUpRight, Check, ChevronDown, FileText, ShieldCheck, Users, ListChecks} from 'lucide-react';
import Link from 'next/link';
import BrandMark from '../components/BrandMark';
import {ThemeToggle} from '../components/ThemeProvider';
import {HeroCase, MobileMenu, NotesView, Story} from '../components/LandingMotion';
import './landing.css';
import './public-accent.css';

export const metadata:Metadata={
  title:'collectDesk',
  description:'Track overdue invoices, assign follow-ups and check verified receipts in one case history. Explore CollectDesk with fictional data.'
};

const roles=[
  {title:'Creditor',copy:'Submits invoices and tracks progress.',can:['Create and submit cases','Follow public updates','Track verified recovery']},
  {title:'Administrator',copy:'Reviews cases and verifies receipts.',can:['Review and assign cases','Verify or reverse receipts','Pause, resume or close cases']},
  {title:'Case operator',copy:'Manages day-to-day follow-ups.',can:['Work assigned cases only','Post updates and internal notes','Schedule follow-ups']}
];

const faqs=[
  {q:'Does CollectDesk collect money or contact debtors?',a:'No. It is a case management workspace. It does not move money, message debtors, or process real invoices.'},
  {q:'What counts toward recovery?',a:'Only verified receipts count. For example, a verified ₹40,000 receipt followed by a ₹5,000 reversal adds ₹35,000 to recovery. Both entries stay in the ledger.'},
  {q:'Who can create an account?',a:'Public registration creates creditor accounts, using the registration methods enabled for this preview. Administrator and operator accounts are set up separately.'},
  {q:'Does a closed case mean the invoice was paid?',a:'No. Closing ends the case. The ledger still shows how much was verified and how much remains outstanding.'},
  {q:'Is the data on this page real?',a:'No. Every figure, case number and name here is sample data.'}
];

export default function LandingPage(){
  return <div className="lp">
    <a href="#main-content" className="workspace-skip">Skip to content</a>
    <header className="lp-header">
      <div className="lp-wrap">
        <Link className="lp-brand" href="/" aria-label="CollectDesk home"><BrandMark className="lp-brand-mark"/><span>collect<b>Desk</b></span></Link>
        <nav aria-label="Main navigation">
          <a href="#story">How it works</a><a href="#roles">Roles</a><a href="#questions">Questions</a>
        </nav>
        <div className="lp-account">
          <ThemeToggle/>
          <Link className="lp-signin" href="/login">Sign in</Link>
          <Link className="button button-primary" href="/login?mode=signup">Create account <ArrowRight aria-hidden="true" size={16}/></Link>
          <MobileMenu/>
        </div>
      </div>
    </header>

    <main id="main-content" tabIndex={-1}>
      <section className="lp-hero lp-wrap" aria-labelledby="landing-title">
        <div className="lp-hero-copy">
          <div className="lp-kicker">Invoice collections</div>
          <h1 id="landing-title">Chase overdue <em>invoices.</em></h1>
          <p>Assign follow-ups, share updates and track verified receipts in one case file for each overdue invoice.</p>
          <div className="lp-actions">
            <Link className="button button-primary" href="/login?mode=signup">Create a free account <ArrowRight aria-hidden="true" size={18}/></Link>
            <a className="button button-outline" href="#story">See how it works <ChevronDown aria-hidden="true" size={17}/></a>
          </div>
          <small><ShieldCheck aria-hidden="true" size={16}/> Fictional data only. No real payments.</small>
        </div>
        <HeroCase/>
      </section>

      <section id="story" className="lp-band" aria-labelledby="story-title">
        <div className="lp-wrap">
          <div className="lp-head"><div className="lp-kicker">How it works</div><h2 id="story-title">Follow one invoice <em>from day one.</em></h2><p>See how a ₹40,000 receipt changes the balance on invoice INV-212.</p></div>
          <Story/>
        </div>
      </section>

      <section className="lp-section lp-wrap lp-access" aria-labelledby="updates-title">
        <div>
          <div className="lp-kicker">Case notes</div>
          <h2 id="updates-title">Choose who sees <em>each update.</em></h2>
          <p>Share progress with the creditor and keep internal notes with your team. Switch views to see the difference.</p>
        </div>
        <NotesView/>
      </section>

      <section id="roles" className="lp-section lp-wrap" aria-labelledby="roles-title">
        <div className="lp-head"><div className="lp-kicker">Workspace roles</div><h2 id="roles-title">One case, <em>three roles.</em></h2></div>
        <div className="lp-roles">
          {roles.map((r,i)=>{
            const Icon = [FileText, Users, ListChecks][i];
            return <article key={r.title}>
              <Icon aria-hidden="true" size={28} strokeWidth={1.6}/>
              <h3>{r.title}</h3><p>{r.copy}</p><ul>{r.can.map(c=><li key={c}><Check aria-hidden="true" size={16}/>{c}</li>)}</ul>
            </article>;
          })}
        </div>
      </section>

      <section id="questions" className="lp-section lp-wrap lp-questions" aria-labelledby="questions-title">
        <div className="lp-head"><div className="lp-kicker">Questions</div><h2 id="questions-title">Before you <em>sign up.</em></h2></div>
        <div>
          {faqs.map((f,i)=><details key={f.q} name="faq" open={i===0}><summary>{f.q}<i aria-hidden="true"/></summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-wrap" aria-labelledby="final-title">
        <div className="lp-final">
          <div><h2 id="final-title">Open your first <em>case.</em></h2><p>Try it with a fictional overdue invoice.</p></div>
          <div className="lp-actions">
            <Link className="button button-primary" href="/login?mode=signup">Create a creditor account <ArrowRight aria-hidden="true" size={17}/></Link>
            <Link className="button lp-ghost-dark" href="/login">Sign in</Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-foot lp-wrap">
      <span>© 2026 collectDesk. Sample data only.</span>
      <Link href="/forgot-password">Reset password</Link>
      <a href="https://github.com/Syed-Nazeer-07/CollectDesk" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight aria-hidden="true" size={14}/></a>
    </footer>
  </div>;
}
