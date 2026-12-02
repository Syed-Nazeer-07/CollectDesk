import {indiaDateKey} from './rules.js';

// Preview only: this module cannot send, schedule, or persist any message.
const MILESTONES=Object.freeze([
  {offsetDays:-3,key:'before_due'},
  {offsetDays:0,key:'due_today'},
  {offsetDays:3,key:'overdue_3'},
  {offsetDays:7,key:'overdue_7'},
  {offsetDays:14,key:'overdue_14'},
  {offsetDays:30,key:'overdue_30'}
]);
const dayMs=86400000;
const dateKey=value=>{
  if(value==null)return null;
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toISOString().slice(0,10):null;
};
const dayNumber=key=>Date.parse(key+'T00:00:00.000Z')/dayMs;

export function buildReminderPlan(item,outstandingPaise,now=new Date()){
  if(!Number.isSafeInteger(outstandingPaise)||outstandingPaise<0)
    throw new Error('Invalid outstanding balance');
  const asOf=indiaDateKey(now);
  const dueDate=dateKey(item.dueDate);
  const base={mode:'preview_only',asOf,dueDate,outstandingPaise,currentMilestone:null,nextMilestone:null};
  const blocked=reason=>({...base,status:'blocked',reason});
  if(!dueDate)return blocked('invalid_due_date');
  if(outstandingPaise===0)return blocked('paid');
  if(item.disputed)return blocked('disputed');
  if(!['draft','accepted','in_progress'].includes(item.status))return blocked('case_not_eligible');
  const dueDay=dayNumber(dueDate),today=dayNumber(asOf);
  const milestones=MILESTONES.map(({offsetDays,key})=>({
    key,offsetDays,date:new Date((dueDay+offsetDays)*dayMs).toISOString().slice(0,10)
  }));
  const elapsed=milestones.filter(m=>m.date<=asOf);
  const currentMilestone=elapsed.at(-1)??null;
  const nextMilestone=milestones.find(m=>m.date>asOf)??null;
  return {...base,status:item.status==='draft'?'draft_preview':'preview_ready',
    reason:item.status==='draft'?'requires_case_approval':null,
    currentMilestone,nextMilestone,daysRelativeToDue:today-dueDay};
}
