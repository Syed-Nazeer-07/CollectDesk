import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReminderPlan} from '../src/reminder-plan.js';

const item={dueDate:'2026-12-10',status:'accepted',disputed:false};
const at=(date)=>new Date(date+'T12:00:00Z');
test('preview progresses through due-date milestones without replaying older ones',()=>{
  const p=buildReminderPlan(item,50000,at('2026-12-18'));
  assert.equal(p.mode,'preview_only');
  assert.equal(p.status,'preview_ready');
  assert.equal(p.currentMilestone.key,'overdue_7');
  assert.equal(p.nextMilestone.date,'2026-12-24');
  assert.equal(p.daysRelativeToDue,8);
});
test('upcoming milestone, draft and India business day boundaries',()=>{
  const early=buildReminderPlan({...item,status:'draft'},50000,at('2026-12-01'));
  assert.equal(early.status,'draft_preview');
  assert.equal(early.currentMilestone,null);
  assert.equal(early.nextMilestone.date,'2026-12-07');
  const due=buildReminderPlan(item,50000,new Date('2026-12-09T18:30:00Z'));
  assert.equal(due.asOf,'2026-12-10');
  assert.equal(due.currentMilestone.key,'due_today');
});
test('paid, disputed, held, closed, submitted and rejected cases are blocked',()=>{
  assert.equal(buildReminderPlan(item,0).reason,'paid');
  assert.equal(buildReminderPlan({...item,disputed:true},50000).reason,'disputed');
  for(const status of ['on_hold','closed','submitted','rejected','needs_info','unknown']){
    const plan=buildReminderPlan({...item,status},50000);
    assert.equal(plan.reason,'case_not_eligible');
    assert.equal(plan.nextMilestone,null);
  }
});
test('partial payment is respected and schedule has a finite final milestone',()=>{
  const p=buildReminderPlan(item,12345,at('2027-02-01'));
  assert.equal(p.outstandingPaise,12345);
  assert.equal(p.currentMilestone.key,'overdue_30');
  assert.equal(p.nextMilestone,null);
});
test('invalid balance and missing due date fail closed',()=>{
  for(const amount of [-1,0.1,Infinity,Number.MAX_SAFE_INTEGER+1])
    assert.throws(()=>buildReminderPlan(item,amount));
  assert.equal(buildReminderPlan({...item,dueDate:null},50000).reason,'invalid_due_date');
});
