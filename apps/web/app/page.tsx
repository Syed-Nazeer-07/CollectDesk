import type {Metadata} from 'next';
import Link from 'next/link';
import BrandMark from '../components/BrandMark';
import {ThemeToggle} from '../components/ThemeProvider';
import {HeroCase, NotesView, Reveal, Story} from '../components/LandingMotion';
import './landing.css';
import './public-accent.css';

export const metadata:Metadata={
  title:'collectDesk',
  description:'Track overdue invoices, assign follow-ups and check verified receipts in one case history. Explore CollectDesk with fictional data.'
};

const headline='Chase overdue invoices without losing the thread.'.split(' ');

const roles=[
  {title:'Creditor',copy:'Sends the invoice and watches it move.',can:['Create and submit cases','Follow public updates','See verified recovery']},
  {title:'Administrator',copy:'Decides what happens and what counts.',can:['Review and assign cases','Verify or reverse receipts','Hold, resume or close']},
  {title:'Case operator',copy:'Does the follow-up on assigned cases.',can:['Work assigned cases only','Post updates and internal notes','Schedule follow-ups']}
];

const faqs=[
  {q:'Does CollectDesk collect money or contact debtors?',a:'No. It is a case management workspace. It does not move money, message debtors, or process real invoices.'},
  {q:'What counts toward recovery?',a:'Only receipts an administrator has verified. A reversal is a separate correction entry, so history is never rewritten.'},
  {q:'Who can create an account?',a:'Public registration creates creditor accounts, using the registration methods enabled for this preview. Administrator and operator accounts are set up separately.'},
  {q:'Does a closed case mean the invoice was paid?',a:'No. Closing ends the case. The ledger still shows how much was verified and how much remains outstanding.'},
  {q:'Is the data on this page real?',a:'No. Every figure, case number and name here is sample data.'}
];

const step=(n:number)=>({'--n':n}) as React.CSSProperties;

export default function LandingPage(){
  return <div className="lp">
    <Reveal/>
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
          <Link className="button button-primary" href="/login?mode=signup">Create account</Link>
        </div>
      </div>
    </header>

    <main id="main-content" tabIndex={-1}>
      <section className="lp-hero lp-wrap" aria-labelledby="landing-title">
        <div className="lp-hero-copy">
          <h1 id="landing-title">{headline.map((word,i)=><span key={i}><span style={step(i)}>{word}</span>{' '}</span>)}</h1>
          <p>One case per invoice, one person responsible for it, and a recovery total that only counts verified money.</p>
          <div className="lp-actions">
            <Link className="button button-primary" href="/login?mode=signup">Create a free account</Link>
            <a className="button button-outline" href="#story">See how it works</a>
          </div>
          <small>Preview with sample data. No real payments.</small>
        </div>
        <HeroCase/>
      </section>

      <section id="story" className="lp-band" aria-labelledby="story-title">
        <div className="lp-wrap">
          <div className="lp-head" data-reveal><h2 id="story-title">Follow one invoice</h2><p>Scroll to see what happens to a ₹1,80,000 invoice after it goes overdue.</p></div>
          <Story/>
        </div>
      </section>

      <section className="lp-section lp-wrap" aria-label="What CollectDesk keeps straight">
        <div className="lp-features">
          <article data-reveal style={step(0)}>
            <h3>Every case has an owner</h3><p>An administrator reviews each invoice and assigns a named operator.</p>
            <div className="lp-card lp-mini lp-assign"><div className="lp-row"><b>INV-213</b><span className="lp-pill lp-amber">Assigned</span></div><div className="lp-owner"><i>CO</i><span>Case operator</span></div></div>
          </article>
          <article data-reveal style={step(1)}>
            <h3>Notes stay where they belong</h3><p>Creditors see public updates. Internal notes stay with your team.</p>
            <NotesView/>
          </article>
          <article data-reveal style={step(2)}>
            <h3>Totals you can defend</h3><p>Only verified receipts count. Corrections are added, never erased.</p>
            <div className="lp-card lp-mini lp-sum">
              <p><span>Verified receipt</span><b className="lp-good">+₹40,000</b></p>
              <p><span>Reversal</span><b className="lp-bad">−₹5,000</b></p>
              <p className="lp-total"><span>Counted</span><b>₹35,000</b></p>
            </div>
          </article>
        </div>
      </section>

      <section id="roles" className="lp-section lp-wrap" aria-labelledby="roles-title">
        <div className="lp-head" data-reveal><h2 id="roles-title">Who can do what</h2><p>Each role gets its own view of the same case.</p></div>
        <div className="lp-roles">
          {roles.map((r,i)=><article key={r.title} data-reveal style={step(i)}>
            <h3>{r.title}</h3><p>{r.copy}</p><ul>{r.can.map(c=><li key={c}>{c}</li>)}</ul>
          </article>)}
        </div>
      </section>

      <section id="questions" className="lp-section lp-wrap lp-questions" aria-labelledby="questions-title">
        <div className="lp-head" data-reveal><h2 id="questions-title">Before you sign up</h2><p>What this preview does and does not do.</p></div>
        <div data-reveal>
          {faqs.map((f,i)=><details key={f.q} name="faq" open={i===0}><summary>{f.q}<i aria-hidden="true"/></summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-wrap" aria-labelledby="final-title">
        <div className="lp-final" data-reveal>
          <div><h2 id="final-title">Open your first case.</h2><p>Try it with a fictional overdue invoice.</p></div>
          <div className="lp-actions">
            <Link className="button button-primary" href="/login?mode=signup">Create a creditor account</Link>
            <Link className="button lp-ghost-dark" href="/login">Sign in</Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-foot lp-wrap">
      <span>© 2026 collectDesk. Sample data only.</span>
      <Link href="/forgot-password">Reset password</Link>
      <a href="https://github.com/Syed-Nazeer-07/CollectDesk" target="_blank" rel="noopener noreferrer">GitHub</a>
    </footer>
  </div>;
}
