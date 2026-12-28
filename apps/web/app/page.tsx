import type {Metadata} from 'next';
import Link from 'next/link';
import LandingEffects from '../components/LandingEffects';
import BrandMark from '../components/BrandMark';
import {ThemeToggle} from '../components/ThemeProvider';
import {ArrowDown, ArrowRight, ArrowUpRight, BookOpenCheck, BriefcaseBusiness, ChartNoAxesCombined,
  Check, ClipboardCheck, Clock3, LockKeyhole, Menu, Plus, ShieldCheck, Users} from 'lucide-react';
import HeroDesk from '../components/HeroDesk';
import CasePreview from '../components/CasePreview';
import './landing.css';
import './public-theme.css';

export const metadata:Metadata={
  title:'collectDesk',
  description:'Track overdue invoices, assign follow-ups and check verified receipts in one case history. Explore the CollectDesk workspace with fictional data.'
};

const icons = {
  brief: BriefcaseBusiness, up: ArrowUpRight, right: ArrowRight,
  shield: ShieldCheck, users: Users, clip: ClipboardCheck, tick: Check, lock: LockKeyhole,
  plus: Plus, chart: ChartNoAxesCombined, clock: Clock3, ledger: BookOpenCheck,
};

function Ic({n, size = 18}: {n: keyof typeof icons; size?: number}) {
  const Icon = icons[n];
  return <Icon className="lp-i" aria-hidden="true" size={size} strokeWidth={1.8}/>;
}

function Brand(){
  return <Link className="lp-brand" href="/" aria-label="CollectDesk home">
    <BrandMark className="lp-brand-mark"/><span className="lp-bn">collectDesk</span>
  </Link>;
}

type Row=[label:string,value:string,valueClass?:string,rowClass?:string];
type Stage={title:string;copy:string;who:string;icon:keyof typeof icons;code:string;pill:string;pillTone:string;heading:string;sub:string;rows:Row[]};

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
  {title:'Closed',copy:'The administrator closes the case. The ledger keeps the unpaid balance and all prior entries.',who:'Administrator',icon:'clip',code:'CC-1050 · CLOSED',pill:'Closed',pillTone:'s',heading:'Closed with the full record',sub:'Outstanding balance and recovery stay separate.',
    rows:[['Invoice amount','₹1,80,000'],['Net verified recovery','₹35,000','ok'],['Balance not recovered','₹1,45,000','neg'],['Case history','Full ledger kept']]}
];

const stageNames=['Draft','Submitted','Review','Assigned','Progress','Reconciliation','Closed'];

/* Ribbon and backdrop entries: illustrative events, the same fictional cases as the demos. */
const events=[
  ['INV-212','₹40,000 verified'],['INV-213','Assigned to an operator'],['INV-214','₹12,000 pending'],['INV-215','Closed, ₹96,000 recovered'],
  ['INV-212','₹5,000 reversed'],['INV-213','₹54,000 verified'],['INV-214','Information requested'],['INV-215','Submitted for review']
];
const drift=[
  ['INV-207','₹36,500'],['INV-209','₹1,12,000'],['INV-212','₹40,000'],['INV-218','₹8,750'],['INV-221','₹64,200'],['INV-224','₹2,05,000']
];

const capabilities=[
  {icon:'clip',title:'Invoice case intake',copy:'Create draft cases, submit overdue invoices, and keep your case details organized.'},
  {icon:'shield',title:'Structured case review',copy:'Track review decisions, requests for more information, and case status changes.'},
  {icon:'users',title:'Coordinated operations',copy:'Assigned staff can follow case progress and share appropriate updates.'},
  {icon:'ledger',title:'Verified recovery tracking',copy:'Separate recorded receipts from verified recovery totals, including corrections.'},
  {icon:'chart',title:'Monthly recovery reports',copy:'Compare verified movements with reversals across a selected date range and export the results.'},
  {icon:'clock',title:'Internal follow-up queue',copy:'Schedule and complete next actions with role-restricted task history.'}
] as const;

const steps=[
  {number:'01',title:'Create your account',copy:'Register as a creditor and set up a sample company.'},
  {number:'02',title:'Submit an overdue invoice',copy:'Enter fictional invoice details, check the dates and submit the case for review.'},
  {number:'03',title:'Follow verified progress',copy:'Monitor case milestones, public updates, and verified recovery receipts from one dashboard.'}
];

const roles=[
  {icon:'brief',title:'Creditor',copy:'Submit and track cases for your company.',tags:['Draft invoices','Submit cases','Follow public progress']},
  {icon:'shield',title:'Administrator',copy:'Review cases, assign operators, and verify receipts.',tags:['Review requests','Assign operators','Verify or reverse receipts']},
  {icon:'users',title:'Case operator',copy:'Follow assigned cases and record progress.',tags:['Assigned cases only','Public updates','Internal notes']}
] as const;

const faqs=[
  {q:'Does CollectDesk collect money or contact debtors?',a:'No. It is a case management workspace. It does not move money, message debtors, or process real invoices.'},
  {q:'What counts toward recovery?',a:'Only receipts an administrator has verified. Pending receipts are shown but not counted. A reversal is a separate correction entry, so history is never rewritten.'},
  {q:'Who can create an account?',a:'Public registration creates creditor accounts, using the registration methods enabled for this preview. Administrator and operator accounts are provisioned separately.'},
  {q:'Does a closed case mean the invoice was paid?',a:'No. Closing ends the case. The ledger still shows exactly how much was verified and how much remains outstanding.'},
  {q:'Is the data on this page real?',a:'No. Every figure, case number, and name here is illustrative sample data.'}
];


const statement='A receipt comes in. A reviewer checks it. Only then does it count toward recovery.'.split(' ');

/* Small product pictures for the feature cards. Each plays once when its card appears. */
const visuals=[
  <div className="fv fv-form" key="form"><i/><i/><i/><b>Submitted</b></div>,
  <div className="fv fv-flip" key="flip"><span>Submitted</span><span>In review</span><span>Accepted</span></div>,
  <div className="fv fv-assign" key="assign"><span>CC-1050</span><i/><b>Operator</b></div>,
  <div className="fv fv-receipts" key="receipts">{[['R-01','+ ₹40,000'],['R-02','+ ₹54,000'],['R-03','− ₹5,000']].map(([r,v])=><p key={r}><span>{r}</span><b>{v}</b></p>)}</div>,
  <div className="fv fv-chart" key="chart">{[34,52,41,68,57,83,72,96].map((h,i)=><i key={i} style={{'--h':h+'%','--n':i} as React.CSSProperties}/>)}</div>,
  <div className="fv fv-tasks" key="tasks">{['Call the debtor','Share payment plan','Record receipt'].map(t=><p key={t}><i/>{t}</p>)}</div>
];

function Ledger({rows}:{rows:Row[]}){
  return <div className="lp-kv">{rows.map(([l,v,vc,rc])=><div key={l} className={rc?`lp-${rc}`:undefined}><span>{l}</span><b className={vc?`lp-${vc}`:undefined}>{v}</b></div>)}</div>;
}

export default function LandingPage(){
  return <div className="lp">

    <LandingEffects/>

    <a href="#main-content" className="workspace-skip">Skip to content</a>
    <header className="lp-nav">
      <nav className="lp-nav-pill" aria-label="Main navigation">
        <Brand/>
        <div className="lp-links">
          <a className="lp-nav-link" href="#preview">Demo</a>
          <a className="lp-nav-link" href="#features">Features</a>
          <a className="lp-nav-link" href="#stages">Lifecycle</a>
          <a className="lp-nav-link" href="#roles">Roles</a>
          <a className="lp-nav-link" href="#faq">FAQ</a>
        </div>
        <details className="lp-mobile-nav">
          <summary aria-label="Menu"><Menu size={21}/></summary>
          <div>
            <a href="#preview">Demo</a>
            <a href="#features">Features</a>
            <a href="#stages">Lifecycle</a>
            <a href="#roles">Roles</a>
            <a href="#faq">FAQ</a>
          </div>
        </details>
        <div className="lp-actions">
          <ThemeToggle className="lp-theme-toggle" />
          <Link className="lp-btn lp-btn-ghost" href="/login">Sign in</Link>
          <Link className="lp-btn lp-btn-accent" href="/login?mode=signup">Get started <Ic n="up"/></Link>
        </div>
      </nav>
    </header>

    <main id="main-content" tabIndex={-1}>
      <section className="lp-hero" aria-labelledby="landing-title">
        <div className="lp-drift" aria-hidden="true">
          {['left','right'].map(side=><div key={side} className={'lp-drift-col lp-drift-'+side}>
            {[...drift,...drift].map(([inv,amt],i)=><span key={i} className={i%3===1?'ok':undefined}><small>{inv}</small>{amt}</span>)}
          </div>)}
        </div>
        <div className="lp-wrap lp-hero-copy">
          <div className="lp-intro">
            <h1 id="landing-title">
              <span>Every invoice,</span>{' '}
              <span>accounted for.</span>
            </h1>
            <p>Give every overdue invoice an owner. Track follow-ups, verify receipts and see what’s still outstanding.</p>
            <div className="lp-actions">
              <Link className="lp-btn lp-btn-accent" href="/login?mode=signup">Get started <Ic n="up"/></Link>
              <a className="lp-btn lp-btn-ghost" href="#preview">Explore demo <ArrowDown size={17}/></a>
            </div>
          </div>
          <HeroDesk/>
        </div>
      </section>

      <div className="lp-ribbon" aria-hidden="true">
        <div>{[...events,...events].map(([inv,what],i)=><span key={i}><b>{inv}</b>{what}</span>)}</div>
      </div>

      <section id="preview" className="lp-preview" aria-labelledby="preview-title">
        <div className="lp-wrap">
          <div className="lp-preview-head lp-rv">
            <div>
              
              <h2 id="preview-title">Know what is owed.</h2>
            </div>
            <p>Pick a sample invoice to see how verified receipts and reversals change its balance.</p>
          </div>
          <div className="lp-hero-stage lp-rv">
            <CasePreview/>
          </div>
        </div>
      </section>

      {/* Verification rule */}
      <section className="lp-band lp-invert" aria-labelledby="rule-title">
        <div className="lp-wrap">
          <div className="lp-rule">
            <h2 className="lp-kicker" id="rule-title">Verified recovery</h2>
            <p id="statement">{statement.map((w,i)=><span key={i}><span className="lp-w">{w}</span>{' '}</span>)}</p>
            <p>Pending receipts stay separate. If a reviewer reverses a receipt, the ledger records the correction and keeps the original entry.</p>
          </div>
          <nav className="lp-rail lp-rv" aria-label="Seven case stages">
            {stageNames.map((name,i)=><a key={name} className="lp-chip" href={`#stage-${i}`} title={`Explore ${name} stage`} style={{'--n':i} as React.CSSProperties}><i aria-hidden="true"/>{name}</a>)}
          </nav>
          <div className="lp-stats">
            <div className="lp-stat lp-rv"><span className="lp-kicker lp-k">Lifecycle</span><strong><span data-count="7">7</span></strong><p>case stages, from draft to closed, with a status on every step.</p></div>
            <div className="lp-stat lp-rv" data-reveal-delay={80} style={{'--d':'80ms'} as React.CSSProperties}><span className="lp-kicker lp-k">Workspaces</span><strong><span data-count="3">3</span></strong><p>role-based views for creditors, administrators, and case operators.</p></div>
            <div className="lp-stat lp-rv" data-reveal-delay={160} style={{'--d':'160ms'} as React.CSSProperties}><span className="lp-kicker lp-k">Recovery totals</span><strong><span data-count="100">100</span><sup>%</sup></strong><p>built from verified receipts only. Pending ones are listed, never counted.</p></div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section className="lp-band lp-feature-section" id="features" aria-labelledby="features-title">
        <div className="lp-wrap">
          <div className="lp-stages-head lp-rv">
            
            <h2 id="features-title">From overdue to resolved.</h2>
            <p>Explore each step with the same sample invoice.</p>
          </div>
          <div className="cdl-feature-grid">
            {capabilities.map((item,index)=>(
              <a className="cdl-feature lp-rv" key={item.title} href={`#stage-${[0,2,3,5,5,4][index]}`} aria-label={`Explore ${item.title} in the case lifecycle`}>
                <span className="lp-visual-box" aria-hidden="true">{visuals[index]}</span>
                <span className="cdl-feature-icon"><Ic n={item.icon} size={20}/></span>
                <h3>{item.title}</h3>
                <p>{item.copy}</p><span className="lp-feature-link">See stage <Ic n="right"/></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* STAGES */}
      <section className="lp-band" id="stages" aria-labelledby="stages-title">
        <div className="lp-wrap">
          <div className="lp-stages-head lp-rv">
            
            <h2 id="stages-title">Follow one case from draft to close.</h2>
            <p>Scroll through the lifecycle or use the preview arrows to explore each stage. See who acts and what changes in the case record.</p>
          </div>
          <div className="lp-stages">
            <div className="lp-steps">
              {stages.map((s,i)=><div key={s.title} id={`stage-${i}`} className={i===0?'lp-step lp-on':'lp-step'} data-i={i}>
                <span className="lp-no">Stage {i+1} of {stages.length}</span><h3>{s.title}</h3><p>{s.copy}</p>
                <span className="lp-who"><Ic n={s.icon}/>{s.who}</span>
              </div>)}
            </div>
            <div className="lp-visual" aria-label="Case stage preview">
              <nav className="lp-stage-controls" aria-label="Walkthrough navigation">
                <span className="lp-stage-control-label"><span>Case walkthrough</span><strong data-stage-current>01 / 07</strong></span>
                <span className="lp-stage-control-actions">
                  <a className="lp-stage-prev" href="#stage-0" aria-label="Previous stage" aria-disabled="true" tabIndex={-1}><Ic n="right"/></a>
                  <a className="lp-stage-next" href="#stage-1" aria-label="Next stage"><Ic n="right"/></a>
                </span>
              </nav>
              <div className="lp-panel-stack">
              {stages.map((s,i)=><div key={s.title} className={i===0?'lp-panel lp-on':'lp-panel'} data-i={i} aria-hidden={i!==0}>
                <div className="lp-panel-top"><b>{s.code}</b><span className={`lp-st lp-st-${s.pillTone}`}>{s.pill}</span></div>
                <h4>{s.heading}</h4><p>{s.sub}</p>
                <div className="lp-track" aria-hidden="true">{stages.map((_,j)=><i key={j} className={j<=i?'lp-f':undefined}/>)}</div>
                <Ledger rows={s.rows}/>
              </div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROLE-BASED ACCESS */}
      <section className="lp-paper lp-band" id="roles" aria-labelledby="roles-title">
        <div className="lp-wrap">
          
          <h2 id="roles-title">Who can do what?</h2>
          <p className="lp-lead">Each role has a different view of the same case.</p>
          <div className="lp-role-grid">
            {roles.map(r=><article key={r.title} className="lp-role lp-rv">
              <span className="lp-role-ico"><Ic n={r.icon}/></span>
              <div><h3>{r.title}</h3><p>{r.copy}</p><ul>{r.tags.map(t=><li key={t}>{t}</li>)}</ul></div>
            </article>)}
          </div>
          <div className="lp-note"><Ic n="lock"/><span>Public registration creates creditor accounts only. Administrator and operator access is set up by authorized staff.</span></div>
        </div>
      </section>

      {/* CUSTOMER ONBOARDING */}
      <section className="lp-band" id="how-it-works" aria-labelledby="how-title">
        <div className="lp-wrap">
          <div className="lp-stages-head lp-rv">
            
            <h2 id="how-title">Get started in three steps.</h2>
            <p>Use fictional information only. CollectDesk does not contact debtors or process payments.</p>
          </div>
          <div className="cdl-steps">
            {steps.map(step=>(
              <div className="cdl-step lp-rv" key={step.number}>
                <span className="cdl-step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + CTA */}
      <section className="lp-band" id="faq" aria-labelledby="faq-title">
        <div className="lp-wrap">
          <div className="lp-faq-grid">
            <div><h2 id="faq-title">Before you sign up.</h2><p className="lp-lead">CollectDesk is a sample-data preview. Here is what it does and does not do.</p></div>
            <div>
              {faqs.map((f,i)=><details key={f.q} open={i===0}><summary>{f.q}<span className="lp-pl"><Ic n="plus"/></span></summary><p>{f.a}</p></details>)}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-final" aria-labelledby="final-title">
        <div className="lp-wrap lp-rv">
          <h2 id="final-title">Try your first case.</h2>
          <p>Explore the workspace with a fictional overdue invoice.</p>
          <div className="lp-cta-actions">
            <Link className="lp-btn lp-btn-accent lp-btn-lg" href="/login?mode=signup">Create a creditor account <Ic n="right"/></Link>
            <Link className="lp-btn lp-btn-ghost lp-btn-lg" href="/login">Sign in</Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-foot">
      <div className="lp-wrap">
        <div className="lp-foot-cols">
          <div><Brand/><p>Commercial collections case management for creditors, administrators, and operators.</p></div>
          <div><h5>Product</h5><a href="#stages">How it works</a><a href="#roles">Roles</a><a href="#faq">FAQ</a></div>
          <div><h5>Access</h5><Link href="/login?mode=signup">Create account</Link><Link href="/login">Sign in</Link><Link href="/forgot-password">Reset password</Link></div>
          <div><h5>Project</h5><a href="https://github.com/Syed-Nazeer-07/CollectDesk" target="_blank" rel="noopener noreferrer">GitHub</a><a href="#faq">Preview information</a></div>
        </div>
        <div className="lp-foot-note"><span>© 2026 collectDesk · Commercial collections case management</span><span>Sample data only. No real payments are processed.</span></div>
        <p className="lp-word" aria-hidden="true">collectDesk</p>
      </div>
    </footer>
  </div>;
}
