'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUpRight,FolderKanban,Wallet,Clock3,CheckCircle2,TrendingUp,Circle} from 'lucide-react';
import AppShell from '@/components/AppShell';
import {CaseTable} from '@/components/Widgets';
import {api,Dashboard,money,User,label} from '@/lib/api';

const statusColors:Record<string,string>={
  draft:'#94a3b8',submitted:'#d8a558',needs_info:'#bf8167',accepted:'#6d90bc',
  in_progress:'#208879',on_hold:'#a18d69',rejected:'#ba7373',closed:'#687e9b'
};

export default function DashboardPage(){
  const [data,setData]=useState<Dashboard|null>(null);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    setError('');
    api<Dashboard>('/dashboard/summary',{signal:controller.signal})
      .then(d=>{if(active)setData(d);})
      .catch(e=>{if(active&&!controller.signal.aborted)setError(e.message);});
    return()=>{active=false;controller.abort();};
  },[refresh]);
  return <AppShell title="Overview" subtitle="Case status, outstanding balances and verified recoveries.">
    {(user:User)=><div className="dashboard-content">
      {error?<div className="message error" role="alert">{error} <button type="button" onClick={()=>setRefresh(v=>v+1)}>Retry</button></div>:!data?
        <div className="loading-panel" role="status"><div className="spinner"/> Loading dashboard…</div>:<>
        <div className="workspace-section-heading"><h2>Financial overview</h2><span>{data.attention?.asOf?'As of '+data.attention.asOf+' · India':'Current balances'}</span></div>
        <section className="metrics-grid" aria-label="Key metrics">
          <Stat name="Outstanding balance" value={money(data.summary.totalOutstandingPaise)} icon={<Wallet size={19}/>} priority sub="Excludes drafts and rejected cases"/>
          <Stat name="Verified recovered" value={money(data.summary.verifiedRecoveredPaise)} icon={<CheckCircle2 size={19}/>} priority sub="Verified receipts less reversals"/>
          <Stat name={user.role==='admin'?'Awaiting review':user.role==='operator'?'Assigned active cases':'Active cases'} value={String(user.role==='admin'?data.summary.awaitingReview:data.summary.activeCases)} icon={<TrendingUp size={19}/>} sub={user.role==='admin'?'Submitted cases requiring a decision':'Accepted, in progress or on hold'}/>
          <Stat name="Overdue active cases" value={String(data.attention?.overdueCount??0)} icon={<FolderKanban size={19}/>} sub="Active unpaid cases past due"/>
        </section>
        {user.role==='creditor'&&<GettingStarted user={user} dashboard={data}/>}
        {data.summary.totalCases===0&&user.role==='creditor'?<section className="panel ops-empty"><h4>No cases yet</h4><p>Use New case above to enter a fictional invoice, save a draft, or submit an overdue case for review.</p><Link className="text-link" href="/cases">View case register <ArrowRight size={15}/></Link></section>:<>
        <div className="middle-grid dashboard-priority-grid">
          <PriorityWork data={data} role={user.role}/>
          <section className="panel status-panel">
            <div className="panel-head"><div><h3>Case status</h3><p>Choose a status to filter the register</p></div><Link href="/cases" className="text-link">All cases <ArrowRight size={15}/></Link></div>
            <div className="status-breakdown">
              {data.statusBreakdown.filter(s=>s.count>0).length>0
                ? data.statusBreakdown.filter(s=>s.count>0).map(s=>{
                    const percent=Math.round((s.count/Math.max(data.summary.totalCases,1))*100);
                    return <Link key={s.status} className="status-breakdown-row" href={`/cases?status=${s.status}`}>
                      <span className="status-breakdown-name"><i style={{background:statusColors[s.status]}}/>{label(s.status)}</span>
                      <span className="status-breakdown-meter"><span style={{width:`${percent}%`,background:statusColors[s.status]}}/></span>
                      <strong>{s.count}</strong><ArrowUpRight size={15} aria-hidden="true"/>
                    </Link>;
                  })
                : <div className="dashboard-empty">No case activity yet. <Link href="/cases">Open the case register</Link>.</div>}
            </div>
          </section>
        </div>
        {data.attention&&data.attention.overdueCount>0&&<AttentionPanel attention={data.attention} role={user.role}/>}
        <section className="panel cases-panel">
          <div className="panel-head"><div><h3>Recent cases</h3><p>Latest updates across your accessible cases</p></div><Link href="/cases" className="text-link">View all cases <ArrowRight size={15}/></Link></div>
          <CaseTable cases={data.recentCases}/>
        </section>
        <section className="panel dashboard-report-strip" aria-label="Recovery reporting">
          <div><span>Illustrative service fees</span><strong>{money(data.summary.estimatedFeesPaise)}</strong><small>On verified recoveries only. No real funds are handled.</small></div>
          <Link href="/reports" className="dashboard-report-link"><span><strong>Recovery movements</strong><small>Monthly receipts, reversals and CSV reports</small></span><ArrowUpRight size={18}/></Link>
        </section>
        </>}
      </>}
    </div>}
  </AppShell>;
}


/** Actual scoped counts drive the next-action queue, never fabricated urgency. */
function PriorityWork({data,role}:{data:Dashboard;role:User['role']}){
  const count=(status:string)=>data.statusBreakdown.find(row=>row.status===status)?.count??0;
  const entries=role==='creditor'?[
    {title:'Requests for more information',detail:'Respond to review requests',count:count('needs_info'),href:'/cases?status=needs_info'},
    {title:'Unsubmitted drafts',detail:'Finish or submit saved invoices',count:count('draft'),href:'/cases?status=draft'}
  ]:role==='admin'?[
    {title:'Cases awaiting review',detail:'Approve, reject or request information',count:data.summary.awaitingReview,href:'/cases?status=submitted'},
    {title:'Follow-ups due',detail:'Open the internal follow-up queue',count:data.tasks?.due,href:'/follow-ups'},
    {title:'Cases on hold',detail:'Review paused cases',count:count('on_hold'),href:'/cases?status=on_hold'}
  ]:[
    {title:'Follow-ups due',detail:'Open the internal follow-up queue',count:data.tasks?.due,href:'/follow-ups'},
    {title:'In-progress assignments',detail:'Continue work on assigned cases',count:count('in_progress'),href:'/cases?status=in_progress'},
    {title:'Cases on hold',detail:'Review paused assignments',count:count('on_hold'),href:'/cases?status=on_hold'}
  ];
  const active=entries.filter(entry=>typeof entry.count==='number'&&entry.count>0);
  const quiet=entries.filter(entry=>entry.count===0);
  const unknown=entries.filter(entry=>entry.count===undefined);
  return <section className="panel focus-panel dashboard-priority" aria-labelledby="priority-work-title">
    <div className="panel-head"><div><h3 id="priority-work-title">{role==='creditor'?'Your next actions':role==='admin'?'Operations queues':'Assigned work'}</h3><p>Start with the work that needs your attention.</p></div></div>
    {active.length===0&&<div className="priority-clear"><CheckCircle2 size={19} aria-hidden="true"/><span>{unknown.length?'No items in the available queues.':'No pending items in these queues.'}</span></div>}
    {[...active,...quiet,...unknown].map(entry=><Link key={entry.href} href={entry.href} className={'priority-entry'+(entry.count&&entry.count>0?' priority-entry-active':'')}>
      <span className="priority-entry-copy"><strong>{entry.title}</strong><small>{entry.detail}</small></span>
      <span className="priority-count">{entry.count??'—'}</span><ArrowUpRight size={16} aria-hidden="true"/>
    </Link>)}
    <div className="priority-tools">
      {role==='admin'&&<Link className="text-link" href="/operations">Operations control <ArrowRight size={15}/></Link>}
      {role==='operator'&&<Link className="text-link" href="/cases">All assigned cases <ArrowRight size={15}/></Link>}
      <Link className="text-link" href={role==='creditor'?'/cases':'/follow-ups'}>{role==='creditor'?'Open case register':'Follow-up queue'} <ArrowRight size={15}/></Link>
    </div>
  </section>;
}

function Stat({name,value,sub,icon,priority=false}:{name:string;value:string;sub:string;icon:React.ReactNode;priority?:boolean}){
  return <div className={priority?"metric-card metric-financial":"metric-card"}><div className="metric-top"><span>{name}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><p>{sub}</p></div>;
}


/** Source-driven onboarding: progress is calculated from real scoped case data,
 * not localStorage or fabricated completion flags. */
function GettingStarted({user,dashboard}:{user:User;dashboard:Dashboard}){
  const statuses=dashboard.statusBreakdown;
  const hasSubmitted=statuses.some(s=>s.count>0&&s.status!=='draft');
  const hasDecision=statuses.some(s=>s.count>0&&
    ['needs_info','rejected','accepted','in_progress','on_hold','closed'].includes(s.status));
  const steps=[
    {title:'Company workspace',detail:'Your account is connected to its company.',done:Boolean(user.organizationId),href:'/account'},
    {title:'Create your first case',detail:'Save a fictional invoice as a draft.',done:dashboard.summary.totalCases>0,href:'/cases'},
    {title:'Submit for review',detail:'Send an overdue sample invoice.',done:hasSubmitted,href:'/cases?status=draft'},
    {title:'Follow the decision',detail:'See review updates and the case timeline.',done:hasDecision,href:'/cases'}
  ];
  const done=steps.filter(s=>s.done).length;
  if(done===steps.length)return null;
  return <details className="onboarding-panel" aria-labelledby="onboarding-title">
    <summary className="onboarding-summary"><strong id="onboarding-title">Getting started</strong><span>{done} of {steps.length} completed</span></summary>
    <div className="onboarding-panel-top">
      <div><h3>Set up your collection workflow</h3>
        <p>Follow these steps using sample records. Need help? <Link href="/support" className="text-link">Contact support <ArrowUpRight size={13}/></Link></p>
      </div>
    </div>
    <div className="onboarding-progress-track" role="progressbar"
      aria-label="Getting started progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done}>
      <span style={{width:`${done/steps.length*100}%`}}/>
    </div>
    <div className="onboarding-steps">
      {steps.map((step,i)=>{
        const inner=<>{step.done?<CheckCircle2 size={19} aria-hidden="true"/>:<Circle size={19} aria-hidden="true"/>}
          <strong>{i+1}. {step.title}</strong><span>{step.detail}</span></>;
        return step.done?
          <div key={step.title} className="onboarding-step onboarding-step-done" aria-label={step.title+' completed'}>{inner}</div>:
          <Link key={step.title} className="onboarding-step" href={step.href} aria-label={step.title}>{inner}</Link>;
      })}
    </div>
  </details>;
}

/** Backend-scoped, deterministic attention queue; never estimates collection probability. */
function AttentionPanel({attention,role}:{attention:NonNullable<Dashboard['attention']>;role:User['role']}){
  return <section className="panel cases-panel" aria-labelledby="attention-heading">
    <div className="panel-head">
      <div><h3 id="attention-heading">{role==='operator'?'Assigned cases requiring attention':'Overdue collection exposure'}</h3>
        <p>Active unpaid cases only · As of {attention.asOf} (India)</p></div>
      <Link href="/cases?sort=due" className="text-link">Open register <ArrowRight size={15}/></Link>
    </div>
    <div className="attention-layout">
      <div className="focus-panel">
        <div className="finance-totals"><span>{attention.overdueCount} overdue active cases</span><strong>{money(attention.overdueOutstandingPaise)}</strong><p>Remaining principal after verified receipts and reversals.</p></div>
        <div className="status-breakdown attention-aging" aria-label="Outstanding balance by days overdue">
          {attention.aging.map(bucket=>{
            const percentage=attention.overdueOutstandingPaise?100*bucket.outstandingPaise/attention.overdueOutstandingPaise:0;
            return <div className="status-breakdown-row attention-aging-row" key={bucket.band}>
              <span className="status-breakdown-name">{bucket.band} days ({bucket.count})</span>
              <span className="status-breakdown-meter" aria-hidden="true"><span style={{width:percentage+'%',background:statusColors.in_progress}}/></span>
              <strong>{money(bucket.outstandingPaise)}</strong>
            </div>;
          })}
        </div>
      </div>
      <div className="focus-panel">
        <div className="panel-head"><div><h3>Oldest unpaid cases</h3><p>Up to five, ordered by age then outstanding balance</p></div></div>
        {attention.priorityCases.length?attention.priorityCases.map(item=>
          <Link key={item.id} href={'/cases/'+item.id} className="action-row">
            <span className="action-row-symbol"><Clock3 size={19}/></span>
            <span><strong>{item.caseCode} · {item.debtorName}</strong><small>{item.overdueDays} days overdue · {label(item.status)} · {money(item.outstandingPaise)} outstanding</small></span>
            <ArrowUpRight size={18} aria-hidden="true"/>
          </Link>):<div className="dashboard-empty">No active unpaid overdue cases in your workspace.</div>}
      </div>
    </div>
  </section>;
}
