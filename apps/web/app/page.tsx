import type {Metadata} from 'next';
import Link from 'next/link';
import LandingEffects from '../components/LandingEffects';
import BrandMark from '../components/BrandMark';
import {ThemeToggle} from '../components/ThemeProvider';
import './landing.css';

export const metadata:Metadata={
  title:'collectDesk',
  description:'A clearer workspace for overdue invoice intake, case review, operator coordination, and verified recovery tracking. Explore CollectDesk and create a creditor workspace.'
};

/* Inline icon sprite (Lucide-style paths) keeps the page free of extra dependencies. */
function Sprite(){
  return <svg width={0} height={0} style={{position:'absolute'}} aria-hidden="true" focusable="false">
    <defs>
      <symbol id="lp-i-brief" viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></symbol>
      <symbol id="lp-i-up" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></symbol>
      <symbol id="lp-i-right" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>
      <symbol id="lp-i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></symbol>
      <symbol id="lp-i-tick" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
      <symbol id="lp-i-shield" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></symbol>
      <symbol id="lp-i-users" viewBox="0 0 24 24"><path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/></symbol>
      <symbol id="lp-i-clip" viewBox="0 0 24 24"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></symbol>
      <symbol id="lp-i-lock" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2"/><circle cx="12" cy="16" r="1"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></symbol>
      <symbol id="lp-i-plus" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></symbol>
      <symbol id="lp-i-folder" viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></symbol>
    </defs>
  </svg>;
}
function Ic({n,size}:{n:string;size?:number}){
  return <svg className="lp-i" aria-hidden="true" focusable="false" style={size?{fontSize:size}:undefined}><use href={`#lp-i-${n}`}/></svg>;
}
function Brand({footer}:{footer?:boolean}){
  return <Link className="lp-brand" href="/" aria-label="CollectDesk home" style={footer?{padding:0,height:'auto'}:undefined}>
    <BrandMark className="lp-brand-mark"/><span className="lp-bn">collect<i>Desk</i></span>
  </Link>;
}

type Row=[label:string,value:string,valueClass?:string,rowClass?:string];
type Stage={title:string;copy:string;who:string;icon:string;code:string;pill:string;pillTone:string;heading:string;sub:string;rows:Row[]};

/* Real CollectDesk lifecycle: Draft → Submitted → Review → Assigned → Progress → Reconciliation → Closed. All figures are sample data. */
const stages:Stage[]=[
  {title:'Draft',copy:'Create a case from an overdue invoice. Edit the details until they are right.',who:'Creditor',icon:'brief',code:'CC-1050 · DRAFT',pill:'Draft',pillTone:'s',heading:'Prepare the case',sub:'Fields stay editable until you submit.',
    rows:[['Invoice','INV-212'],['Amount due','₹1,80,000'],['Days overdue','47'],['Next action','Submit for review']]},
  {title:'Submitted',copy:'Send the case to the administrators. It waits in the queue with a clear status.',who:'Creditor',icon:'brief',code:'CC-1050 · SUBMITTED',pill:'Submitted',pillTone:'s',heading:'Sent to administrators',sub:'The creditor can follow progress from here.',
    rows:[['Submitted by','Creditor'],['Case status','Submitted'],['Visible to creditor','Yes','ok'],['Next action','Administrator review']]},
  {title:'Review',copy:'An administrator approves the case or asks for more information.',who:'Administrator',icon:'shield',code:'CC-1050 · REVIEW',pill:'In review',pillTone:'a',heading:'Review the request',sub:'Approve it, or ask the creditor for more.',
    rows:[['Invoice','INV-212'],['Documents check','Complete','ok'],['Decision','Approve · Request info'],['Next action','Assign an operator']]},
  {title:'Assigned',copy:'An operator takes ownership, so every case has one named person behind it.',who:'Administrator',icon:'shield',code:'CC-1050 · ASSIGNED',pill:'Assigned',pillTone:'a',heading:'One named owner',sub:'Operators only see the cases assigned to them.',
    rows:[['Assigned to','Case operator'],['Assigned by','Administrator'],['Creditor notified','Yes','ok'],['Next action','Begin work']]},
  {title:'Progress',copy:'The operator logs activity. Public updates reach the creditor, internal notes stay internal.',who:'Case operator',icon:'users',code:'CC-1050 · PROGRESS',pill:'In progress',pillTone:'g',heading:'Activity, by audience',sub:'Choose what the creditor sees and what stays internal.',
    rows:[['Public update','Payment plan proposed'],['Internal note','Debtor asked for 30 days'],['Case status','In progress'],['Next action','Record receipt']]},
  {title:'Reconciliation',copy:'Receipts are verified, rejected, or reversed. Only verified ones move the total.',who:'Administrator',icon:'shield',code:'CC-1050 · RECONCILIATION',pill:'Verifying',pillTone:'g',heading:'Receipts, checked',sub:'The recovery total counts verified entries only.',
    rows:[['Receipt R-01','+ ₹40,000 · verified','ok'],['Receipt R-02','₹25,000 · pending','dim'],['Reversal R-03','− ₹5,000','neg'],['Net verified recovery','₹35,000','','total']]},
  {title:'Closed',copy:'The case closes with its full ledger intact. Closing does not mean the invoice was paid in full.',who:'Administrator',icon:'clip',code:'CC-1050 · CLOSED',pill:'Closed',pillTone:'s',heading:'Closed with the full record',sub:'Outstanding balance and recovery stay separate.',
    rows:[['Invoice amount','₹1,80,000'],['Net verified recovery','₹35,000','ok'],['Balance not recovered','₹1,45,000','neg'],['Case history','Full ledger kept']]}
];

const capabilities=[
  {icon:'clip',title:'Invoice case intake',copy:'Create draft cases, submit overdue invoices, and keep your case details organized.'},
  {icon:'shield',title:'Structured case review',copy:'Track review decisions, requests for more information, and case status changes.'},
  {icon:'users',title:'Coordinated operations',copy:'Assigned staff can follow case progress and share appropriate updates.'},
  {icon:'tick',title:'Verified recovery tracking',copy:'Separate recorded receipts from verified recovery totals, including corrections.'},
  {icon:'tick',title:'Monthly recovery reports',copy:'Compare verified movements with reversals across a selected date range and export the results.'},
  {icon:'tick',title:'Internal follow-up queue',copy:'Schedule and complete next actions with role-restricted task history.'}
];

const steps=[
  {number:'01',title:'Create your account',copy:'Use an available sign-up method, then enter your company details.'},
  {number:'02',title:'Submit an overdue invoice',copy:'Enter debtor and invoice details, confirm dates, and submit the claim for administrative review.'},
  {number:'03',title:'Follow verified progress',copy:'Monitor case milestones, public updates, and verified recovery receipts from one dashboard.'}
];

const roles=[
  {icon:'brief',title:'Creditor',copy:'Submit and track cases for your company.',tags:['Draft invoices','Submit cases','Follow public progress']},
  {icon:'shield',title:'Administrator',copy:'Review cases, assign operators, and verify receipts.',tags:['Review requests','Assign operators','Verify or reverse receipts']},
  {icon:'users',title:'Case operator',copy:'Follow assigned cases and record progress.',tags:['Assigned cases only','Public updates','Internal notes']}
];

const faqs=[
  {q:'Does CollectDesk collect money or contact debtors?',a:'No. It is a case management workspace. It does not move money, message debtors, or process real invoices.'},
  {q:'What counts toward recovery?',a:'Only receipts an administrator has verified. Pending receipts are shown but not counted. A reversal is a separate correction entry, so history is never rewritten.'},
  {q:'Who can create an account?',a:'Public registration creates creditor accounts, using the registration methods enabled for this preview. Administrator and operator accounts are provisioned separately.'},
  {q:'Does a closed case mean the invoice was paid?',a:'No. Closing ends the case. The ledger still shows exactly how much was verified and how much remains outstanding.'},
  {q:'Is the data on this page real?',a:'No. Every figure, case number, and name here is illustrative sample data.'}
];


function Ledger({rows}:{rows:Row[]}){
  return <div className="lp-kv">{rows.map(([l,v,vc,rc])=><div key={l} className={rc?`lp-${rc}`:undefined}><span>{l}</span><b className={vc?`lp-${vc}`:undefined}>{v}</b></div>)}</div>;
}

export default function LandingPage(){
  return <div className="lp">
    <Sprite/>
    <LandingEffects/>

    <a href="#main-content" className="workspace-skip">Skip to content</a>
    <header className="lp-nav">
      <nav className="lp-nav-pill" aria-label="Main navigation">
        <Brand/>
        <a className="lp-nav-link" href="#features">Features</a>
        <a className="lp-nav-link" href="#stages">Lifecycle</a>
        <a className="lp-nav-link" href="#roles">Roles</a>
        <a className="lp-nav-link" href="#faq">FAQ</a>
        <details className="lp-mobile-nav">
          <summary>Menu</summary>
          <div>
            <a href="#features">Features</a>
            <a href="#stages">Lifecycle</a>
            <a href="#roles">Roles</a>
            <a href="#faq">FAQ</a>
          </div>
        </details>
        <ThemeToggle className="lp-theme-toggle" />
        <Link className="lp-btn lp-btn-ghost" href="/login">Sign in</Link>
        <Link className="lp-btn lp-btn-accent" href="/login?mode=signup">Get started <Ic n="up"/></Link>
      </nav>
    </header>

    <main id="main-content" tabIndex={-1}>
      {/* HERO */}
      <section className="lp-hero" aria-labelledby="landing-title">
        <div className="lp-wrap">
          <div className="lp-hero-copy">
          <span className="lp-pill"><span className="lp-dot"/>Commercial collections workspace · sample preview</span>
          <h1 id="landing-title">Know what is owed. <em>Know what is recovered.</em></h1>
          <p className="lp-hero-sub">Replace scattered invoice records, follow-ups and status updates with one shared case history. See outstanding balances and verified recoveries without losing track of who owns the next action.</p>
          <div className="lp-hero-cta">
            <Link className="lp-btn lp-btn-accent lp-btn-lg" href="/login?mode=signup">Create a creditor account <Ic n="right"/></Link>
            <a className="lp-btn lp-btn-ghost lp-btn-lg" href="#stages">See how it works <Ic n="up"/></a>
          </div>
          <div className="lp-hero-assure">
            <span><Ic n="check"/>Clear case visibility</span>
            <span><Ic n="check"/>Access assigned by role</span>
            <span><Ic n="check"/>Verified-only recovery totals</span>
          </div>

          </div>
          <div className="lp-preview-label"><span className="lp-kicker">Product overview</span><span>Sample workspace · fictional invoices</span></div>
          <div className="lp-hero-stage" aria-label="Illustrative CollectDesk workspace with sample cases">
            <div className="lp-dash">
              <div className="lp-dash-top"><span className="lp-dots" aria-hidden="true"><i/><i/><i/></span><span>Workspace overview</span><span className="lp-sample">SAMPLE DATA</span></div>
              <div className="lp-dash-body">
                <h2>Case portfolio</h2>
                <div className="lp-dstats">
                  <div className="lp-dstat"><span>Active cases <Ic n="folder"/></span><strong>1</strong><small>Assigned to an operator</small></div>
                  <div className="lp-dstat"><span>Awaiting review <Ic n="clip"/></span><strong>1</strong><small>In the review queue</small></div>
                  <div className="lp-dstat"><span>Verified recovery <Ic n="check"/></span><strong>₹35,000</strong><small>Sample receipts less reversals</small></div>
                </div>
                <div className="lp-drows">
                  <div className="lp-drow"><span>Case</span><span>Status</span><span>Outstanding</span></div>
                  <div className="lp-drow"><span><b>CC-1050</b><small>Invoice INV-212</small></span><span className="lp-st lp-st-g">In progress</span><span>₹1,45,000</span></div>
                  <div className="lp-drow"><span><b>CC-1051</b><small>Invoice INV-213</small></span><span className="lp-st lp-st-a">Submitted</span><span>₹82,000</span></div>
                  <div className="lp-drow"><span><b>CC-1052</b><small>Invoice INV-214</small></span><span className="lp-st lp-st-s">Needs info</span><span>₹48,000</span></div>
                </div>
              </div>
            </div>
          </div>
          <p className="lp-legal"><Ic n="shield" size={15}/>Product preview using sample data. Not for real invoices, debtor outreach, or payment collection.</p>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section className="lp-band lp-feature-section" id="features" aria-labelledby="features-title">
        <div className="lp-wrap">
          <div className="lp-stages-head">
            <span className="lp-kicker">Core platform</span>
            <h2 id="features-title">Keep the work moving.</h2>
            <p>The case register, review queue and recovery ledger share the same record. Choose a capability to see where it fits in the workflow.</p>
          </div>
          <div className="cdl-feature-grid">
            {capabilities.map((item,index)=>(
              <a className="cdl-feature" key={item.title} href={`#stage-${[0,2,3,5,5,4][index]}`} aria-label={`Explore ${item.title} in the case lifecycle`}>
                <span className="cdl-feature-icon"><Ic n={item.icon} size={22}/></span>
                <h3>{item.title}</h3>
                <p>{item.copy}</p><span className="lp-feature-link">Explore workflow <Ic n="right"/></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* CUSTOMER ONBOARDING */}
      <section className="lp-band" id="how-it-works" style={{paddingTop:0}} aria-labelledby="how-title">
        <div className="lp-wrap">
          <div className="lp-stages-head">
            <span className="lp-kicker">Getting started</span>
            <h2 id="how-title">Get started in three steps.</h2>
            <p>Create a fictional case in a creditor workspace and follow its progress.</p>
          </div>
          <div className="cdl-steps">
            {steps.map(step=>(
              <div className="cdl-step" key={step.number}>
                <span className="cdl-step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Case walkthrough: real native controls, no automatic scrolling or moving targets. */}
      <section className="lp-band lp-lifecycle" id="stages" aria-labelledby="stages-title">
        <div className="lp-wrap">
          <div className="lp-stages-head">
            <span className="lp-kicker">Interactive walkthrough · sample data</span>
            <h2 id="stages-title">One case. Seven decisions.</h2>
            <p>Explore the same fictional invoice from draft to closure. Open any stage to see who acts, what changes and how the record is preserved.</p>
          </div>
          <div className="lp-lifecycle-list">
            {stages.map((s,i)=><details key={s.title} id={`stage-${i}`} className="lp-lifecycle-stage" name="case-lifecycle" open={i===0}>
              <summary>
                <span className="lp-stage-index">{String(i+1).padStart(2,'0')}</span>
                <span className="lp-stage-title"><strong>{s.title}</strong><small>{s.who}</small></span>
                <span className="lp-stage-description">{s.copy}</span>
                <span className="lp-stage-toggle" aria-hidden="true"><Ic n="plus"/></span>
              </summary>
              <div className="lp-stage-body">
                <div className="lp-stage-context"><span className="lp-kicker">{s.code}</span><h3>{s.heading}</h3><p>{s.sub}</p><span className={`lp-st lp-st-${s.pillTone}`}>{s.pill}</span>
                  {i===5&&<p className="lp-stage-rule">Verified receipts minus reversals determine the recovery total. Pending receipts do not count.</p>}
                  {i===6&&<p className="lp-stage-rule">Closing a case is not the same as collecting its full balance.</p>}
                </div>
                <Ledger rows={s.rows}/>
              </div>
            </details>)}
          </div>
        </div>
      </section>

      {/* ROLE-BASED ACCESS */}
      <section className="lp-paper lp-band" id="roles" aria-labelledby="roles-title">
        <div className="lp-wrap">
          <span className="lp-kicker">Built for collaboration</span>
          <h2 id="roles-title">The right workspace for the right people.</h2>
          <p className="lp-lead">Your account sets your permissions, so nobody picks or switches roles at sign-in.</p>
          <div className="lp-role-grid">
            {roles.map(r=><article key={r.title} className="lp-role">
              <span className="lp-role-ico"><Ic n={r.icon}/></span>
              <div><h3>{r.title}</h3><p>{r.copy}</p><ul>{r.tags.map(t=><li key={t}>{t}</li>)}</ul></div>
            </article>)}
          </div>
          <div className="lp-note"><Ic n="lock"/><span>Public registration creates creditor accounts only. Administrator and operator access is set up by authorized staff.</span></div>
        </div>
      </section>

      {/* FAQ + CTA */}
      <section className="lp-band" id="faq" aria-labelledby="faq-title">
        <div className="lp-wrap">
          <div className="lp-faq-grid">
            <div><span className="lp-kicker">Questions</span><h2 id="faq-title">Before you sign up.</h2><p className="lp-lead">CollectDesk is a sample-data preview. Here is what it does and does not do.</p></div>
            <div>
              {faqs.map((f,i)=><details key={f.q} open={i===0}><summary>{f.q}<span className="lp-pl"><Ic n="plus"/></span></summary><p>{f.a}</p></details>)}
            </div>
          </div>
          <div className="lp-cta">
            <div><h2>Start with a clearer workflow.</h2><p>Create your creditor workspace and see how CollectDesk connects the pieces.</p></div>
            <div className="lp-cta-actions">
              <Link className="lp-btn lp-btn-accent lp-btn-lg" href="/login?mode=signup">Create your account <Ic n="right"/></Link>
              <Link className="lp-btn lp-btn-ghost lp-btn-lg" href="/login">Sign in</Link>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-foot">
      <div className="lp-wrap">
        <div className="lp-foot-cols">
          <div><Brand footer/><p>Commercial collections case management for creditors, administrators, and operators.</p></div>
          <div><h5>Product</h5><a href="#stages">How it works</a><a href="#roles">Roles</a><a href="#faq">FAQ</a></div>
          <div><h5>Access</h5><Link href="/login?mode=signup">Create account</Link><Link href="/login">Sign in</Link><Link href="/forgot-password">Reset password</Link></div>
          <div><h5>Project</h5><a href="https://github.com/Syed-Nazeer-07/CollectDesk" target="_blank" rel="noopener noreferrer">GitHub</a><a href="#faq">Preview information</a></div>
        </div>
        <div className="lp-foot-note"><span>© 2026 collectDesk · Commercial collections case management</span><span>Sample data only. No real payments are processed.</span></div>
      </div>
    </footer>
  </div>;
}
