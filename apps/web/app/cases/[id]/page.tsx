'use client';
import {useCallback,useEffect,useState} from 'react';
import {useParams} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CalendarDays,FileText,ReceiptText,Clock3,ShieldCheck,CheckCircle2,AlertCircle,UserRound,LockKeyhole,Coins,MessageSquareText,RefreshCw} from 'lucide-react';
import AppShell from '@/components/AppShell';import {Status} from '@/components/Widgets';
import EvidencePanel from '@/components/EvidencePanel';
import FollowUpPanel from '@/components/FollowUpPanel';
import {api,Detail,User,Receipt,money,date,parsePaise} from '@/lib/api';
export default function DetailPage(){const params=useParams();const id=String(params.id);return <AppShell title="Case details" subtitle="Review the case, timeline, and verified financial progress." action={false}>
  {user=><CaseWorkspace key={id} id={id} currentUser={user}/>}
</AppShell>;
}
function CaseWorkspace({id,currentUser}:{id:string;currentUser:User}){
const [data,setData]=useState<Detail|null>(null),[operators,setOperators]=useState<{id:string;name:string}[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
const [editing,setEditing]=useState(false),[editForm,setEditForm]=useState({debtorName:'',invoiceNo:'',issueDate:'',dueDate:'',amount:'',description:'',evidenceLabel:'',disputed:false});
const [submissionNotice,setSubmissionNotice]=useState(false);
useEffect(()=>{setSubmissionNotice(new URLSearchParams(window.location.search).get('submission')==='retry');},[]);
const [decision,setDecision]=useState('accept'),[reason,setReason]=useState(''),[rate,setRate]=useState('20'),[operator,setOperator]=useState(''),[note,setNote]=useState(''),[visibility,setVisibility]=useState('creditor'),[receiptAmount,setReceiptAmount]=useState(''),[receiptRef,setReceiptRef]=useState('');
const [operatorError,setOperatorError]=useState(''),[operatorLoading,setOperatorLoading]=useState(false);
const [statusAction,setStatusAction]=useState<'hold'|'resume'|'close'|null>(null);
const [statusReason,setStatusReason]=useState('');
const [confirmClosure,setConfirmClosure]=useState(false);
const [reverseReceiptId,setReverseReceiptId]=useState<string|null>(null);
const [reverseReason,setReverseReason]=useState('');
const [confirmReversal,setConfirmReversal]=useState(false);
const [rejectReceiptId,setRejectReceiptId]=useState<string|null>(null);
const [rejectReason,setRejectReason]=useState('');
const load=useCallback(()=>api<Detail>(`/cases/${id}`).then(setData).catch(e=>{setError(e.message);throw e;}),[id]);
useEffect(()=>{load().catch(()=>{});},[load]);

useEffect(()=>{if(data?.case){const c=data.case;setEditForm({debtorName:c.debtorName,invoiceNo:c.invoiceNo,issueDate:c.issueDate.slice(0,10),dueDate:c.dueDate.slice(0,10),amount:(c.principalPaise/100).toFixed(2),description:c.description||'',evidenceLabel:c.evidenceLabel||'',disputed:c.disputed||false});}},[data]);
const loadOperators=useCallback(()=>{
  if(currentUser.role!=='admin')return;
  setOperatorLoading(true);setOperatorError('');
  api<{operators:{id:string;name:string}[]}>('/operators')
    .then(r=>{setOperators(r.operators);setOperator(v=>r.operators.some(o=>o.id===v)?v:r.operators[0]?.id||'');})
    .catch(e=>{setOperatorError(e.message||'Could not load operators.');setOperators([]);setOperator('');})
    .finally(()=>setOperatorLoading(false));
},[currentUser.role]);
useEffect(()=>{loadOperators();},[loadOperators]);
useEffect(()=>{
  if(currentUser.role==='admin'&&data?.case?.assignedTo&&operators.some(o=>o.id===data.case.assignedTo)){
    setOperator(data.case.assignedTo);
  }
},[currentUser.role,data?.case?.assignedTo,operators]);
async function action(path:string,body?:unknown):Promise<boolean>{setError('');setSuccess('');setBusy(true);try{await api(path,{method:'POST',...(body?{body:JSON.stringify(body)}:{})});try{await load();setSuccess('Action saved successfully.');}catch{setError('The server accepted this action, but the case could not refresh. Reload before trying again to avoid duplicate changes.');}return true;}catch(e:any){setError(e.message);return false;}finally{setBusy(false)}}
async function saveEdits(e:React.FormEvent){e.preventDefault();setError('');setBusy(true);try{await api(`/cases/${id}`,{method:'PATCH',body:JSON.stringify({...Object.fromEntries(Object.entries(editForm).filter(([key])=>key!=='amount')),principalPaise:parsePaise(editForm.amount,100)})});setEditing(false);try{await load();setSuccess('Draft updated successfully.')}catch{setError('The edit was accepted, but the refreshed case could not load. Reload before retrying.');}}catch(e:any){setError(e.message)}finally{setBusy(false)}}
const item=data?.case;
const active=!!item&&['accepted','in_progress','on_hold'].includes(item.status);
const pendingReceipts=data?.receipts.filter(r=>r.status==='recorded').length??0;
const roleGuidance=item?currentUser.role==='creditor'
  ? item.status==='draft'?'Review invoice details and submit once the invoice is overdue.':item.status==='needs_info'?'The reviewer needs more information. Update the invoice and submit it again.':item.status==='submitted'?'Your case is awaiting an administrator’s review.':item.status==='rejected'?'Review the decision note. This case is not active.':item.status==='closed'?'This case is closed; any remaining balance is not necessarily recovered.':'Follow the shared case activity and verified recovery totals.'
  : currentUser.role==='operator'?(active?'Manage the next follow-up and post appropriate case updates.':'Review the case history. No operational changes are available in this status.')
  : item.status==='submitted'?'Review the invoice and record a reasoned decision.':item.status==='accepted'?'Assign an operator to begin collection work.':pendingReceipts?'Review pending receipts before they affect recovery totals.':active?'Manage assignments, case status and the verified ledger.':'Review the case history and reconcile any recorded ledger entries.':'';
return <><Link href="/cases" className="back-link"><ArrowLeft size={16}/> Back to cases</Link>{submissionNotice&&<div className="message error" role="status">Your draft was saved, but submission could not be confirmed. Check its status and use Submit for review again if it is still a draft.</div>}{error&&<div className="message error" role="alert">{error}</div>}{success&&<div className="message success" role="status">{success}</div>}{!data||!item?error?<div className="loading-panel"><button type="button" className="button button-outline" onClick={()=>{setError('');load().catch(()=>{});}}>Retry loading case</button></div>:<div className="loading-panel"><div className="spinner"/> Loading case…</div>:<>
<div className="detail-head panel"><div><div className="eyebrow">CASE REFERENCE</div><div className="detail-headline"><h2>{item.caseCode}</h2><Status status={item.status}/></div><p>{item.debtorName} <span className="detail-dot">·</span> Invoice {item.invoiceNo}</p></div><div className="detail-amount"><small>INVOICE PRINCIPAL</small><strong>{money(item.principalPaise)}</strong></div></div>
<div className="detail-metrics"><div className="detail-metric"><small>Outstanding</small><b>{money(data.financials.outstandingPaise)}</b><span>Principal remaining</span></div><div className="detail-metric"><small>Verified recovered</small><b>{money(data.financials.recoveredPaise)}</b><span>Verified receipts only</span></div><div className="detail-metric"><small>Estimated fee</small><b>{money(data.financials.feePaise)}</b><span>Illustrative rate of {(item.feeRateBps/100).toLocaleString("en-IN",{maximumFractionDigits:2})}%</span></div></div>
{currentUser.role==='creditor'&&<ReminderPreview key={item.id+':'+item.updatedAt+':'+data.financials.outstandingPaise} id={id}/>}
{editing&&currentUser.role==='creditor'&&['draft','needs_info'].includes(item.status)&&<form className="panel section-panel edit-panel" onSubmit={saveEdits}><div className="panel-head"><div><h3>Edit draft details</h3><p>Save updates before resubmitting for review</p></div></div><div className="input-grid"><label className="field">Debtor business<input required minLength={2} maxLength={160} value={editForm.debtorName} onChange={e=>setEditForm(v=>({...v,debtorName:e.target.value}))}/></label><label className="field">Invoice number<input required minLength={2} maxLength={70} value={editForm.invoiceNo} onChange={e=>setEditForm(v=>({...v,invoiceNo:e.target.value}))}/></label><label className="field">Issue date<input required type="date" value={editForm.issueDate} onChange={e=>setEditForm(v=>({...v,issueDate:e.target.value}))}/></label><label className="field">Due date<input required type="date" min={editForm.issueDate} value={editForm.dueDate} onChange={e=>setEditForm(v=>({...v,dueDate:e.target.value}))}/></label><label className="field">Invoice amount (₹)<input required type="number" step="0.01" min="1" value={editForm.amount} onChange={e=>setEditForm(v=>({...v,amount:e.target.value}))}/></label><label className="field">Evidence reference (text only)<input maxLength={120} value={editForm.evidenceLabel} onChange={e=>setEditForm(v=>({...v,evidenceLabel:e.target.value}))}/></label><label className="field full">Description<textarea rows={3} maxLength={1200} value={editForm.description} onChange={e=>setEditForm(v=>({...v,description:e.target.value}))}/></label></div><label className="checkbox-field" style={{marginTop:18}}><input type="checkbox" checked={editForm.disputed} onChange={e=>setEditForm(v=>({...v,disputed:e.target.checked}))}/> Invoice is disputed</label><div className="form-actions"><button type="button" className="button button-muted" onClick={()=>setEditing(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>Save changes</button></div></form>}
<nav className="case-section-nav" aria-label="Case sections">
  <a href="#case-actions">Next action</a><a href="#case-information">Invoice</a>{currentUser.role!=='creditor'&&active&&<a href="#case-followup">Follow-up</a>}{data.receipts.length>0&&<a href="#case-receipts">Receipts{currentUser.role==='admin'&&pendingReceipts>0?' ('+pendingReceipts+' pending)':''}</a>}<a href="#case-activity">Activity</a>{currentUser.role==='admin'&&<a href="#case-reconciliation">Reconciliation</a>}
</nav>
<div className="detail-columns"><aside className="detail-aside"><div className="panel section-panel actions-panel" id="case-actions"><h3>Next action</h3><p className="case-next-guidance">{roleGuidance}</p>
{currentUser.role==='operator'&&active&&<a className="button button-primary full-button" href="#case-followup">Manage follow-up <ArrowRight size={16}/></a>}
{currentUser.role==='admin'&&pendingReceipts>0&&<a className="button button-primary full-button" href="#case-receipts">Review {pendingReceipts} pending receipt{pendingReceipts===1?'':'s'} <ArrowRight size={16}/></a>}
{currentUser.role==='creditor'&&['draft','needs_info'].includes(item.status)&&<><button className="button button-outline full-button" onClick={()=>setEditing(v=>!v)}>{editing?'Cancel editing':'Edit draft details'}</button><button className="button button-primary full-button" disabled={busy} onClick={()=>action(`/cases/${id}/submit`)}>Submit for review <ArrowRight size={16}/></button></>}
{currentUser.role==='admin'&&item.status==='submitted'&&<form onSubmit={e=>{e.preventDefault();action(`/cases/${id}/review`,{decision,reason,feeRateBps:Math.round(Number(rate)*100)})}} className="action-form"><label className="field">Review decision<select value={decision} onChange={e=>setDecision(e.target.value)}><option value="accept">Accept case</option><option value="request_info">Request information</option><option value="reject">Reject case</option></select></label>{decision==='accept'&&<label className="field">Proposed contingency rate<select value={rate} onChange={e=>setRate(e.target.value)}><option value="15">15%</option><option value="20">20%</option><option value="25">25%</option><option value="30">30%</option></select></label>}<label className="field">Reason / decision note<textarea value={reason} required minLength={4} maxLength={600} onChange={e=>setReason(e.target.value)} placeholder="Document the review decision…" rows={3}/></label><button disabled={busy} type="submit" className="button button-primary full-button">Save review decision <ArrowRight size={16}/></button></form>}
{currentUser.role==='admin'&&['accepted','in_progress'].includes(item.status)&&<details className="case-action-group" key={item.status} open={item.status==='accepted'}><summary>{item.assignedTo?'Change assignment':'Assign operator'}</summary><form className="action-form" onSubmit={e=>{e.preventDefault();action(`/cases/${id}/assign`,{operatorId:operator})}}><label className="field">Assign case operator<select value={operator} onChange={e=>setOperator(e.target.value)} disabled={operatorLoading||!!operatorError||operators.length===0} required><option value="">{operatorLoading?'Loading operators…':operatorError?'Operators unavailable':operators.length?'Select an operator':'No active operators available'}</option>{operators.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>{operatorError&&<p role="alert" className="operator-load-note">{operatorError} <button type="button" onClick={loadOperators}>Retry</button></p>}{!operatorLoading&&!operatorError&&operators.length===0&&<p className="operator-load-note">No active operator accounts exist. An administrator must provision a staff account before assignment.</p>}{item.assignedTo&&<p className="operator-load-note">Currently assigned to: {operators.find(o=>o.id===item.assignedTo)?.name||'Assigned staff member'}</p>}<button type="submit" disabled={busy||operatorLoading||!!operatorError||!operator||item.assignedTo===operator} className="button button-primary full-button">{item.assignedTo?'Update assignment':'Assign case'} <ArrowRight size={16}/></button></form></details>}
{currentUser.role==='admin'&&['accepted','in_progress','on_hold'].includes(item.status)&&<details className="case-action-group case-status-controls">
  <summary>Change case status</summary><div className="action-form">
  <p className="fine-print">Record an operational decision with a reason. Closing a case is final and does not mean its outstanding balance was collected.</p>
  <div className="case-status-buttons">
    {item.status!=='on_hold'&&<button type="button" className="button button-outline" disabled={busy} onClick={()=>{setStatusAction('hold');setStatusReason('');setConfirmClosure(false)}}>Place on hold</button>}
    {item.status==='on_hold'&&<button type="button" className="button button-outline" disabled={busy} onClick={()=>{setStatusAction('resume');setStatusReason('');setConfirmClosure(false)}}>Resume case</button>}
    <button type="button" className="button button-muted" disabled={busy} onClick={()=>{setStatusAction('close');setStatusReason('');setConfirmClosure(false)}}>Close case</button>
  </div>
  {statusAction&&<form className="case-status-form" onSubmit={e=>{e.preventDefault();if(statusAction==='close'&&!confirmClosure)return;action(`/cases/${id}/status`,{action:statusAction,reason:statusReason}).then(ok=>{if(ok){setStatusAction(null);setStatusReason('');setConfirmClosure(false)}})}}>
    <label className="field">Reason for {statusAction==='hold'?'placing on hold':statusAction==='resume'?'resuming':'closing'}<textarea rows={2} minLength={4} maxLength={400} required value={statusReason} onChange={e=>setStatusReason(e.target.value)} placeholder="Describe the reason for this status change"/></label>
    {statusAction==='close'&&<label className="checkbox-field"><input type="checkbox" checked={confirmClosure} onChange={e=>setConfirmClosure(e.target.checked)}/>I understand closure is final and may leave an outstanding balance</label>}
    <div className="receipt-correction-actions"><button className="button button-muted" type="button" onClick={()=>setStatusAction(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy||(statusAction==='close'&&!confirmClosure)}>Confirm {statusAction==='hold'?'hold':statusAction==='resume'?'resume':'closure'}</button></div>
  </form>}
</div></details>}
{['admin','operator'].includes(currentUser.role)&&['accepted','in_progress','on_hold'].includes(item.status)&&<details className="case-action-group" open={currentUser.role==='operator'}><summary>Post case update</summary><form className="action-form" onSubmit={e=>{e.preventDefault();const submitted=note;action(`/cases/${id}/activity`,{text:submitted,visibility}).then(ok=>{if(ok)setNote(current=>current===submitted?'':current)})}}><label className="field">Add case activity<textarea rows={3} minLength={3} required value={note} onChange={e=>setNote(e.target.value)} placeholder="Record a progress update…"/></label><label className="field">Visibility<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="creditor">Visible to creditor</option><option value="internal">Internal staff only</option></select></label><button disabled={busy} type="submit" className="button button-outline full-button">Post update</button></form></details>}
{currentUser.role==='admin'&&['accepted','in_progress','on_hold'].includes(item.status)&&<details className="case-action-group"><summary>Record a receipt</summary><form className="action-form" onSubmit={e=>{e.preventDefault();const amount=receiptAmount,reference=receiptRef;let amountPaise:number;try{amountPaise=parsePaise(amount);}catch(e){setError(e instanceof Error?e.message:'Invalid amount.');return;}action(`/cases/${id}/receipts`,{amountPaise,reference,retrySafe:true}).then(ok=>{if(ok){setReceiptAmount(current=>current===amount?'':current);setReceiptRef(current=>current===reference?'':current)}})}}><label className="field">Amount (INR)<input value={receiptAmount} onChange={e=>setReceiptAmount(e.target.value)} type="number" step="0.01" min="0.01" required placeholder="0.00"/></label><label className="field">Evidence reference<input value={receiptRef} onChange={e=>setReceiptRef(e.target.value)} minLength={3} required placeholder="e.g. UTR-2026-001"/></label><p className="fine-print">Pending receipts never affect recovery totals. An authorized administrator must verify them first.</p><button disabled={busy} type="submit" className="button button-outline full-button">Record pending receipt</button></form></details>}
{currentUser.role==='creditor'&&!['draft','needs_info'].includes(item.status)&&<div className="restricted-note"><LockKeyhole size={18}/><span>Review and assignment actions are managed by authorized staff.</span></div>}
{currentUser.role==='operator'&&!['accepted','in_progress','on_hold'].includes(item.status)&&<div className="restricted-note"><LockKeyhole size={18}/><span>No operator actions are currently available.</span></div>}
<p className="fine-print case-financial-note">Only verified ledger entries affect recovery totals. Case closure does not mean payment was received.</p></div></aside><section className="detail-main"><div className="panel section-panel" id="case-information"><div className="panel-head"><div><h3>Case information</h3><p>Invoice details and current context</p></div><span className="panel-meta"><FileText size={16}/></span></div><div className="information-grid"><div><small>Case operator</small><strong>{item.operatorName || (item.assignedTo ? "Assigned operator" : "Awaiting assignment")}</strong></div><div><small>Invoice number</small><strong>{item.invoiceNo}</strong></div><div><small>Debtor company</small><strong>{item.debtorName}</strong></div><div><small>Issued on</small><strong>{date(item.issueDate)}</strong></div><div><small>Due date</small><strong>{date(item.dueDate)}</strong></div><div><small>Invoice disputed</small><strong>{item.disputed?'Yes':'No'}</strong></div><div><small>Evidence reference</small><strong>{item.evidenceLabel||'Not provided'}</strong></div></div>{item.disputed&&<div className="description-box amber-box" role="note"><small>DISPUTED INVOICE</small><p>This invoice is marked as disputed. Review the supporting context carefully before accepting or progressing this case.</p></div>}{item.description&&<div className="description-box"><small>CASE DESCRIPTION</small><p>{item.description}</p></div>}{item.decisionReason&&<div className="description-box amber-box"><small>REVIEW NOTE</small><p>{item.decisionReason}</p></div>}</div>

{currentUser.role!=='creditor'&&['accepted','in_progress','on_hold'].includes(item.status)&&<FollowUpPanel caseId={id}/>}
{data.receipts.length>0&&<div className="panel section-panel" id="case-receipts">
  <div className="panel-head"><div><h3>Recorded receipts</h3><p>Only verified entries affect recovery totals. Corrections are recorded as reversals.</p></div>{currentUser.role==='admin'&&pendingReceipts>0&&<span className="panel-meta">{pendingReceipts} pending</span>}</div>
  <div className="receipts">{data.receipts.map(r=><div className="receipt-row" key={r.id}>
    <div><b>{money(r.amountPaise)}{r.kind==='reversal'?' (reversal)':''}</b><small>{r.reference} · {date(r.createdAt)}</small></div>
    <span className={`status status-${r.status}`}>{r.status==='recorded'?'Awaiting verification':r.status==='verified'?'Verified':'Rejected'}</span>
    {currentUser.role==='admin'&&r.status==='recorded'&&(
      data.approvalPolicy?.separateReceiptApproval&&r.recordedBy===currentUser.id
        ?<small className="muted">Another administrator must verify</small>
        :<button type="button" className="button button-small button-primary" disabled={busy} onClick={()=>{if(window.confirm(`Verify ${money(r.amountPaise)} for reference ${r.reference}? This will change the verified recovery ledger.`))void action(`/cases/${id}/receipts/${r.id}/verify`);}}>Verify</button>
    )}
    {currentUser.role==='admin'&&r.status==='recorded'&&<button type="button" className="button button-small button-outline" disabled={busy} onClick={()=>{setRejectReceiptId(v=>v===r.id?null:r.id);setRejectReason('')}}>Reject pending</button>}
    {currentUser.role==='admin'&&rejectReceiptId===r.id&&<form className="receipt-correction" onSubmit={e=>{e.preventDefault();const submitted=rejectReason;action(`/cases/${id}/receipts/${r.id}/reject`,{reason:submitted}).then(ok=>{if(ok){setRejectReceiptId(null);setRejectReason('')}})}}>
      <label className="field">Reason for rejecting pending receipt<textarea required minLength={4} maxLength={400} rows={2} value={rejectReason} onChange={e=>setRejectReason(e.target.value)} placeholder="Explain why this pending receipt is invalid"/></label>
      <div className="receipt-correction-actions"><button type="button" className="button button-muted" onClick={()=>setRejectReceiptId(null)}>Cancel</button><button type="submit" className="button button-outline" disabled={busy}>Confirm pending rejection</button></div>
    </form>}
    {currentUser.role==='admin'&&r.kind==='receipt'&&r.status==='verified'&&!data.receipts.some(other=>other.kind==='reversal'&&other.status==='verified'&&other.reversedFrom===r.id)&&
      <button type="button" className="button button-small button-outline" disabled={busy} onClick={()=>{setReverseReceiptId(v=>v===r.id?null:r.id);setReverseReason('');setConfirmReversal(false)}}>Correct receipt</button>}
    {currentUser.role==='admin'&&reverseReceiptId===r.id&&<form className="receipt-correction" onSubmit={e=>{e.preventDefault();if(!confirmReversal)return;const submitted=reverseReason;action(`/cases/${id}/receipts/${r.id}/reverse`,{reason:submitted}).then(ok=>{if(ok){setReverseReceiptId(null);setReverseReason('');setConfirmReversal(false)}})}}>
      <label className="field">Reason for correction<textarea required minLength={4} maxLength={400} rows={2} value={reverseReason} onChange={e=>setReverseReason(e.target.value)} placeholder="Explain why this verified receipt must be reversed"/></label>
      <label className="checkbox-field"><input type="checkbox" checked={confirmReversal} onChange={e=>setConfirmReversal(e.target.checked)}/>I understand this creates a separate reversing ledger entry</label>
      <div className="receipt-correction-actions"><button type="button" className="button button-muted" onClick={()=>{setReverseReceiptId(null);setConfirmReversal(false)}}>Cancel</button><button className="button button-outline" disabled={busy||!confirmReversal} type="submit">Reverse verified entry</button></div>
    </form>}
  </div>)}</div>
</div>}
<EvidencePanel caseId={id} role={currentUser.role} status={item.status}/>
<div className="panel section-panel" id="case-activity"><div className="panel-head"><div><h3>Case activity</h3><p>Actions and decisions visible to your account</p></div><span className="panel-meta">{data.activities.length} EVENTS</span></div>{!data.activities.length?<div className="activity-empty">No events yet.</div>:<div className="timeline">{data.activities.map((a,i)=><div className="timeline-item" key={a.id}><div className="timeline-axis"><div className="timeline-circle">{a.kind==='verified'?<CheckCircle2 size={15}/>:a.kind==='review'?<ShieldCheck size={15}/>:<MessageSquareText size={15}/>}</div>{i<data.activities.length-1&&<div className="timeline-line"/>}</div><div className="timeline-body"><div className="timeline-heading"><strong>{a.kind==='note'?'Case update':a.kind.charAt(0).toUpperCase()+a.kind.slice(1)}</strong><time>{date(a.createdAt)}</time></div><p>{a.text}</p><div className="timeline-by">{a.actor} {a.visibility==='internal'?'· Internal note':''}</div></div></div>)}</div>}</div>
{currentUser.role==='admin'&&<ReconciliationPanel key={data.case.updatedAt} id={id}/>}
</section></div>
</>}</>;
}


type Reconciliation={totals:{outstandingPaise:number;recoveredPaise:number;feePaise:number}|null;pendingPaise:number;receiptCount:number;requiresReview:boolean;issues:{code:string;receiptId?:string;eventId?:string;kind?:string}[]};
function ReconciliationPanel({id}:{id:string}){
  const [report,setReport]=useState<Reconciliation|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  async function runCheck(){
    setLoading(true);setError('');setReport(null);
    try{setReport(await api<Reconciliation>(`/cases/${id}/reconciliation`));}
    catch(e){setError(e instanceof Error?e.message:'Reconciliation unavailable.');}
    finally{setLoading(false);}
  }
  return <section className="panel section-panel reconciliation-panel" id="case-reconciliation" aria-label="Ledger reconciliation">
    <div className="panel-head"><div><h3>Ledger reconciliation</h3><p>Compare receipt entries, reversal links and their audit history. Read-only check.</p></div>
      <button className="button button-outline button-small" type="button" disabled={loading} onClick={runCheck}>{loading?'Checking…':'Run reconciliation'}</button></div>
    {error&&<p className="message error" role="alert">{error}</p>}
    {report&&<div aria-live="polite">
      <p className={report.requiresReview?'message error':'message success'}>{report.requiresReview?`${report.issues.length} item(s) need review; historical entries may lack structured audit links.`:'No discrepancies detected by this check.'}</p>
      <p>{report.receiptCount} receipt entries · {money(report.pendingPaise)} pending</p>
      {report.issues.length>0&&<ul className="recon-issues">{report.issues.map((issue,i)=><li key={i}>{issue.code.replaceAll('_',' ')}{issue.kind?' · '+issue.kind:''}{issue.receiptId?' · '+issue.receiptId:''}{issue.eventId?' · '+issue.eventId:''}</li>)}</ul>}
    </div>}
  </section>;
}

type ReminderMilestone={key:string;offsetDays:number;date:string};
type ReminderPlan={mode:'preview_only';status:'blocked'|'draft_preview'|'preview_ready';reason:string|null;asOf:string;outstandingPaise:number;currentMilestone:ReminderMilestone|null;nextMilestone:ReminderMilestone|null};
const reminderReasons:Record<string,string>={
  paid:'The verified balance is fully paid.',
  disputed:'This invoice is disputed. Do not contact the customer.',
  case_not_eligible:'The current case status does not allow reminder planning.',
  invalid_due_date:'A valid due date is required.',
  requires_case_approval:'Draft preview only. Approval is required before recovery activity.'
};
function milestoneLabel(m:ReminderMilestone){
  return m.offsetDays===0?'Due date':m.offsetDays<0?`${Math.abs(m.offsetDays)} days before due`:`${m.offsetDays} days overdue`;
}
function ReminderPreview({id}:{id:string}){
  const [plan,setPlan]=useState<ReminderPlan|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  async function refresh(){
    setLoading(true);setError('');setPlan(null);
    try{setPlan(await api<ReminderPlan>(`/cases/${encodeURIComponent(id)}/reminder-plan`));}
    catch(e){setError(e instanceof Error?e.message:'Unable to load reminder preview.');}
    finally{setLoading(false);}
  }
  return <section className="panel section-panel" aria-label="Reminder planning">
    <div className="panel-head"><div><h3>Payment reminder preview</h3><p>Review suggested milestones based on the verified outstanding balance.</p></div>
      <button type="button" className="button button-outline" onClick={refresh} disabled={loading}>{loading?'Loading…':plan?'Refresh preview':'Preview schedule'}</button>
    </div>
    <p>Preview only. No messages are scheduled or sent. Use fictional invoices only.</p>
    {error&&<div className="message error" role="alert">{error}</div>}
    <div aria-live="polite" aria-busy={loading}>
      {plan&&<><p>As of {date(plan.asOf)} · Outstanding {money(plan.outstandingPaise)}</p>
        {plan.reason&&<p>{reminderReasons[plan.reason]||'Reminder planning is unavailable.'}</p>}
        {plan.status!=='blocked'&&<div className="input-grid">
          <div><strong>Latest milestone</strong><p>{plan.currentMilestone?`${milestoneLabel(plan.currentMilestone)} · ${date(plan.currentMilestone.date)}`:'No milestone reached yet'}</p></div>
          <div><strong>Next milestone</strong><p>{plan.nextMilestone?`${milestoneLabel(plan.nextMilestone)} · ${date(plan.nextMilestone.date)}`:'No remaining milestones'}</p></div>
        </div>}
      </>}
    </div>
  </section>;
}
