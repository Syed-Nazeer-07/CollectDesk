/**
 * Headless Chromium browser audit against a running fictional CollectDesk demo.
 * Never point this at production. Uses the seed accounts and creates only synthetic cases.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.AUDIT_BASE_URL || 'http://localhost:3000';
if (!['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))
  throw new Error('Run the mutating browser audit against a local seeded instance.');
const password = process.env.DEMO_SEED_PASSWORD;
if (!password || password.length < 12) {
  console.error('Set DEMO_SEED_PASSWORD (12+ chars) for the seeded fictional demo.');
  process.exit(2);
}
await fs.mkdir('browser-audit-results', { recursive: true });
const browser = await chromium.launch({ headless: true });
const sessions = [];
let step = 'initialization';


// Primary actions use white text and a sufficiently dark signal red background.
// Calculate contrast from the browser's computed colors, not hard-coded tokens.
async function assertPrimaryContrast(page,selector){
  const {textColor,background}=await page.locator(selector).first().evaluate(node=>{
    const style=getComputedStyle(node);
    return {textColor:style.color,background:style.backgroundColor};
  });
  function luminance(color){
    const parts=color.match(/[\d.]+/g)?.slice(0,3).map(Number);
    assert.ok(parts?.length===3,'Expected an RGB color for '+selector+': '+color);
    const linear=parts.map(n=>{
      const v=n/255;
      return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
    });
    return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
  }
  const fg=luminance(textColor),bg=luminance(background);
  const ratio=(Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
  assert.ok(ratio>=4.5,
    selector+' contrast below WCAG AA: '+ratio.toFixed(2)+' ('+textColor+' on '+background+')');
  assert.ok(fg>bg,'Primary action should use light text on signal red.');
}

// Measure actual browser layout: catch inline icon/text collisions in empty states.
async function assertEmptyStateLayout(page,containerSelector,iconSelector,titleSelector,textSelector){
  const measurements=await page.locator(containerSelector).first().evaluate((container,selectors)=>{
    const rect=(element)=>{
      if(!element)throw new Error('Missing empty-state child');
      const r=element.getBoundingClientRect();
      return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,
        cx:r.left+r.width/2};
    };
    const icon=container.querySelector(selectors.icon);
    const title=container.querySelector(selectors.title);
    const description=container.querySelector(selectors.text);
    const containerRect=rect(container);
    const style=getComputedStyle(container);
    return {container:containerRect,icon:rect(icon),title:rect(title),
      text:rect(description),display:style.display,direction:style.flexDirection};
  },{icon:iconSelector,title:titleSelector,text:textSelector});
  assert.equal(measurements.display,'flex',containerSelector+' should be a flex layout');
  assert.equal(measurements.direction,'column',containerSelector+' should stack vertically');
  assert.ok(measurements.icon.bottom+3<=measurements.title.top,
    containerSelector+' icon overlaps heading');
  assert.ok(measurements.title.bottom+3<=measurements.text.top,
    containerSelector+' heading overlaps description');
  assert.ok(Math.abs(measurements.icon.cx-measurements.container.cx)<8,
    containerSelector+' icon should be centered');
  assert.ok(Math.abs(measurements.title.cx-measurements.container.cx)<8,
    containerSelector+' heading should be centered');
}

async function assertPlainCaseEmptyState(page){
  const empty=page.locator('.cases-empty-filter');
  assert.equal(await empty.locator('svg,.cases-empty-icon').count(),0,'Case empty state must not contain decorative icon');
  assert.equal(await page.locator('.pagination-actions').count(),0,'Empty results must not show disabled pagination');
  const layout=await empty.evaluate(el=>{
    const box=el.getBoundingClientRect(),h=el.querySelector('h4').getBoundingClientRect(),p=el.querySelector('p').getBoundingClientRect();
    return {centered:Math.abs((box.left+box.width/2)-(h.left+h.width/2))<8,stacked:h.bottom<=p.top,overflow:document.documentElement.scrollWidth>innerWidth+2};
  });
  assert.ok(layout.centered&&layout.stacked&&!layout.overflow,'Text-only case empty state must be aligned and responsive');
}

async function session(email, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1365, height: 900 },
    deviceScaleFactor: 1
  });
  sessions.push(context);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  if (email === 'creditor@demo.collectdesk.test') {
    // Public customer onboarding must be accessible at the main URL on desktop and mobile.
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Know what is owed/i }).waitFor();
    const startLink = page.getByRole('link', { name: /Create a creditor account/i });
    assert.equal(await startLink.getAttribute('href'), '/login?mode=signup',
      'Landing page account creation must open the existing registration flow');
    const story = page.getByRole('group',{name:'Sample invoice walkthrough'});
    await page.waitForFunction(()=>document.querySelector('.invoice-story')?.dataset.playing==='true');
    await story.getByRole('button',{name:'Pause invoice walkthrough'}).click();
    await story.getByRole('button',{name:'Verified',exact:true}).click();
    assert.equal(await story.getAttribute('data-step'),'2');
    assert.equal(await story.getAttribute('data-playing'),'false');
    await story.getByRole('button',{name:'Play invoice walkthrough'}).click();
    await page.waitForFunction(()=>document.querySelector('.invoice-story')?.dataset.step==='0');
    await page.getByRole('link',{name:'Explore demo'}).click();
    await page.waitForURL(/#preview$/);
    await page.waitForFunction(()=>document.querySelector('.invoice-story')?.dataset.playing==='false');
    const sample = page.getByRole('group', {name:'Interactive sample workspace'});
    const ledger = sample.locator('#sample-ledger');
    await page.waitForFunction(()=>document.querySelector('.lp-motion-ready'));
    for (const [invoice, outstanding, recovered] of [
      ['INV-213','₹28,000','₹54,000'],
      ['INV-214','₹48,000','₹0'], // Pending receipts carry no credit.
      ['INV-215','₹0','₹96,000'],
      ['INV-212','₹1,45,000','₹35,000'], // Verified less reversals.
    ]) {
      const row = sample.getByRole('button',{name:new RegExp(invoice)});
      await row.click();
      await ledger.getByText(invoice,{exact:true}).waitFor();
      assert.equal(await row.getAttribute('aria-pressed'),'true');
      assert.equal(await row.locator('strong').innerText(),outstanding);
      assert.equal(await ledger.locator('.sample-summary strong').innerText(),recovered);
    }
    assert.equal(await page.locator('.cdl-feature').count(), 6,
      'Landing page should explain the core product capabilities');
    await page.getByRole('heading',{name:'Monthly recovery reports'}).waitFor();
    await page.getByRole('heading',{name:'Internal follow-up queue'}).waitFor();
    assert.equal(await page.locator('.cdl-step').count(), 3,
      'Customer onboarding should clearly explain each step');
    assert.equal(await page.title(), 'collectDesk',
      'Browser tab should use the short collectDesk brand name');
    assert.equal(await page.locator('.lp-brand svg.lp-brand-mark').count(),2,
      'The landing header and footer should use the shared vector mark');
    if(!mobile){
      const nav=page.getByRole('navigation',{name:'Main navigation'});
      for(const [name,target] of [
        ['Features','features'],['Lifecycle','stages'],['Roles','roles'],['FAQ','faq']
      ]){
        await nav.getByRole('link',{name,exact:true}).click();
        await page.waitForFunction(id=>{
          const link=document.querySelector('.lp-nav-link[href="#'+id+'"]');
          return link?.getAttribute('aria-current')==='location' &&
            link.classList.contains('lp-active') &&
            document.querySelectorAll('.lp-nav-link.lp-active').length===1;
        },target);
      }
      await page.evaluate(()=>document.getElementById('roles')?.scrollIntoView({behavior:'instant',block:'start'}));
      await page.waitForFunction(()=>
        document.querySelector('.lp-nav-link[href="#roles"]')?.getAttribute('aria-current')==='location'
      );
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.waitForFunction(()=>window.scrollY<5);
    }
    assert.ok(await page.locator('link[rel="icon"][href*="icon.svg"]').count() > 0,
      'Website favicon should be present in the browser tab');
    assert.equal(await page.locator('.lp-f-orange, .lp-f-sky').count(),0,
      'Unnecessary circular floating graphics must not be displayed');
    assert.equal(await page.locator('.cdl-feature[href^="#stage-"]').count(),6,
      'Feature cards link directly to relevant stages');
    assert.equal(await page.locator('.lp-orbit').count(),1,'Signature orbit must remain present');
    assert.equal(await page.locator('.lp-chip[href^="#stage-"]').count(),7,'All orbit links must be present');
    assert.equal(await page.locator('.lp-step').count(),7,'All scroll-driven stages must be present');
    assert.ok(await page.locator('#statement .lp-w').count()>10,'Scroll-reveal statement must remain');
    await page.locator('#orbit').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#orbit')?.classList.contains('lp-orbit-running'));
    const orbit=page.locator('#orbit');
    const chip=orbit.locator('.lp-chip').first();
    await orbit.hover({position:{x:10,y:10}});
    const before=await chip.evaluate(el=>el.style.transform);
    await page.waitForFunction(value=>document.querySelector('#orbit .lp-chip')?.style.transform!==value,before);
    assert.ok(await orbit.evaluate(el=>el.classList.contains('lp-orbit-running')),'Hover must not pause orbit');
    const pause=page.getByRole('button',{name:'Pause animation',exact:true});
    await pause.click();
    await page.waitForFunction(()=>!document.querySelector('#orbit')?.classList.contains('lp-orbit-running'));
    await page.getByRole('button',{name:'Resume animation',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#orbit')?.classList.contains('lp-orbit-running'));
    for(const counter of await page.locator('.lp-stat [data-count]').all()){
      await counter.scrollIntoViewIfNeeded();
      await counter.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForFunction(el=>el.textContent===el.dataset.count,await counter.elementHandle(),{timeout:5000});
    }
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-count]')).every(el=>el.textContent===el.dataset.count));


    await page.evaluate(()=>document.querySelector('#stage-5')?.scrollIntoView({behavior:'instant',block:'start'}));
    await page.waitForFunction(()=>document.querySelector('.lp-panel[data-i="5"]')?.classList.contains('lp-on'));
    await page.locator('.lp-panel[data-i="5"]').getByText('Net verified recovery',{exact:true}).waitFor();
    assert.equal(await page.locator('[data-stage-current]').innerText(),'06 / 07');
    await page.getByRole('link',{name:'Next stage',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.lp-panel[data-i="6"]')?.classList.contains('lp-on'));
    assert.equal(await page.getByRole('link',{name:'Next stage',exact:true}).getAttribute('aria-disabled'),'true');
    assert.equal(await page.locator('[data-stage-current]').innerText(),'07 / 07');
    await page.getByRole('link',{name:'Previous stage',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.lp-panel[data-i="5"]')?.classList.contains('lp-on'));
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    if(mobile){
      await page.locator('.lp-mobile-nav summary').click();
      await page.locator('.lp-mobile-nav').getByRole('link',{name:'FAQ'}).click();
      await page.waitForURL(/#faq$/);
      assert.equal(await page.locator('.lp-mobile-nav').getAttribute('open'),null);
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    }
    const roleColor=await page.locator('#roles h2').evaluate(el=>getComputedStyle(el).color);
    assert.notEqual(roleColor,'rgb(244, 238, 221)',
      'Roles heading must remain readable on the role section');
    const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    assert.equal(overflowing, false, 'Landing page must not overflow the viewport');
    await page.screenshot({
      path: mobile ? 'browser-audit-results/mobile-landing.png' : 'browser-audit-results/desktop-landing.png',
      fullPage: true
    });
    await assertPrimaryContrast(page,'.lp .lp-btn-accent');
    assert.equal(await page.locator('.lp .lp-btn-accent').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(223, 24, 39)','Landing primary action must use signal red');
    assert.equal(await page.locator('.lp-brand svg.lp-brand-mark rect').first().getAttribute('fill'),'#202020','Brand artwork must use the graphite monogram tile');
    await startLink.click();
    await page.waitForURL(/\/login\?mode=signup(?:&.*)?$/);
    await page.getByRole('heading', { name: 'Create your account' }).waitFor();
  }
  await page.goto(base + '/login', { waitUntil: 'domcontentloaded' });
  // Catch brand/tagline collisions and undersized fields before signing in.
  const layout = await page.evaluate(async () => {
    await document.fonts.ready;
    const rect = selector => {
      const node = document.querySelector(selector);
      if (!node) throw new Error('Missing login element: ' + selector);
      return node.getBoundingClientRect().toJSON();
    };
    return {
      brand: rect('.story-brand'),
      tagline: rect('.story-tag'),
      story: rect('.login-story'),
      panel: rect('.login-panel'),
      email: rect('.login-form input[type="email"]'),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  });
  // The branding story is intentionally hidden at mobile widths, so both
  // elements have zero-sized boxes there and cannot overlap.
  if (!mobile) assert.ok(layout.brand.bottom + 6 <= layout.tagline.top, 'Brand overlaps login tagline');
  assert.equal(await page.locator('.story-brand svg.brand-mark').count(),1,
    'Login screen should use the shared CollectDesk logo');
  // GIS's personalized sign-in widget is cross-origin, so its interior
  // cannot be inspected in CI. Guard the containing iframe styles against
  // inheriting dark color-scheme and showing a white rectangular gutter.
  const googleFrameStyle=await page.evaluate(()=>{
    const wrap=document.createElement('div');
    wrap.className='auth-google-button';
    const iframe=document.createElement('iframe');
    wrap.appendChild(iframe);
    document.body.appendChild(wrap);
    const outer=getComputedStyle(wrap),inner=getComputedStyle(iframe);
    const result={
      colorScheme:inner.colorScheme,
      outerColorScheme:outer.colorScheme,
      overflow:outer.overflow,
      display:inner.display,
      borderWidth:inner.borderTopWidth
    };
    wrap.remove();
    return result;
  });
  assert.equal(googleFrameStyle.colorScheme,'normal','Google iframe should not inherit dark color-scheme');
  assert.equal(googleFrameStyle.outerColorScheme,'normal','Google button wrapper should avoid dark scheme');
  assert.equal(googleFrameStyle.overflow,'hidden','Google button should clip external iframe gutters');
  assert.equal(googleFrameStyle.display,'block','Google iframe must not create inline baseline gaps');
  assert.ok(layout.email.height >= 50, 'Login fields are too small to use comfortably');
  await assertPrimaryContrast(page,'.login-submit');
  if(!mobile && email==='creditor@demo.collectdesk.test'){
    // Verify both dark and light primary actions, then restore the original theme.
    await page.locator('.theme-toggle-btn').click();
    await assertPrimaryContrast(page,'.login-submit');
    await page.locator('.theme-toggle-btn').click();
  }
  assert.equal(layout.horizontalOverflow, false, 'Login page overflows horizontally');
  if (!mobile) assert.ok(layout.panel.width > layout.story.width, 'Sign-in panel should be wider than branding');
  if (!mobile && email === 'creditor@demo.collectdesk.test') {
    await page.screenshot({ path: 'browser-audit-results/desktop-login.png', fullPage: true });
    assert.equal(await page.locator('.demo-access, .account-picker').count(), 0,
      'The login page must not expose demo-account selectors');
    await page.getByRole('tab', { name: 'Create account' }).click();
    await page.getByRole('heading', { name: 'Create your account' }).waitFor();
    assert.match(page.url(), /\/login\?mode=signup$/,
      'Create account should open in the same right-hand panel');
    await page.goto(base + '/signup', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Create your account' }).waitFor();
    assert.match(page.url(), /\/login\?mode=signup$/,
      'Legacy signup URL should redirect into the unified auth page');
    await page.getByRole('tab', { name: 'Sign in' }).click();
    await page.locator('.login-form input[type="email"]').waitFor();
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await page.getByRole('heading', { name: 'Forgot your password?' }).waitFor();
    await page.goto(base + '/reset-password?token=ci-bogus-token-value-only-for-layout-test');
    await page.getByRole('heading', { name: 'Set a new password' }).waitFor();
    await page.locator('input[autocomplete="new-password"]').first().waitFor();
    await page.goto(base + '/login', {waitUntil:'domcontentloaded'});
    await page.locator('.login-form input[type="email"]').waitFor();
  }
  if (mobile)
    await page.screenshot({ path: 'browser-audit-results/mobile-login.png', fullPage: true });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/dashboard(?:\?.*)?$/);
  await page.getByRole('heading', { name: 'Overview', exact: true }).waitFor();
  assert.equal(await page.locator('.sidebar-top svg.brand-mark').count(),1,
    'Workspace sidebar should use the same logo mark');

  await page.locator('.metrics-grid').waitFor();
  const topbarColor=await page.locator('.topbar').evaluate(node=>getComputedStyle(node).backgroundColor);
  assert.notEqual(topbarColor,'rgba(0, 0, 0, 0)','Sticky workspace toolbar needs an opaque theme background');
  assert.notEqual(topbarColor,'transparent','Sticky workspace toolbar must not be transparent');
  if(email==='creditor@demo.collectdesk.test'){
    await assertPrimaryContrast(page,'.page-heading .button-primary');
    assert.equal(await page.locator('.page-heading .button-primary').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(223, 24, 39)','Workspace primary action must use signal red');
    await assertPrimaryContrast(page,'.action-row-symbol');
  }
  const horizontalOverflow=await page.evaluate(()=>
    document.documentElement.scrollWidth>window.innerWidth+2);
  assert.equal(horizontalOverflow,false,'Dashboard must fit its viewport');
  return page;
}
async function statusIs(page, status) {
  await page.locator('.detail-headline .status').filter({ hasText: status }).waitFor();
}
function log(message) { console.log('PASS ' + message); }
try {
  if(process.env.AUDIT_LOCAL_REGISTRATION==='true'){
    step='local registration and email verification';
    const context=await browser.newContext();
    sessions.push(context);
    const page=await context.newPage();
    await page.goto(base+'/login?mode=signup');
    await page.getByLabel('Your full name').fill('Fictional QA Creditor');
    await page.getByLabel('Company / Creditor name').fill('Fictional QA Company');
    await page.locator('input[type=email]').fill('registration-'+Date.now()+'@example.test');
    for(const field of await page.locator('input[type=password]').all()) await field.fill(password+'Aa1!');
    await page.locator('form button[type=submit]').click();
    await page.waitForURL(/\/dashboard$/);
    await page.locator('.metrics-grid').waitFor();
    await page.getByRole('button',{name:'Sign out'}).click();
    await page.waitForURL(/\/login$/);
    await context.close();
    sessions.pop();
    log('Local email verification creates a creditor workspace and sign-out clears the session');
  }

  step = 'creditor login and case creation';
  const creditor = await session('creditor@demo.collectdesk.test');
  const priority=creditor.locator('.dashboard-priority');
  await priority.getByRole('heading',{name:'Your next actions'}).waitFor();
  assert.equal(await priority.locator('.priority-entry').count(),2,'Creditor queue exposes both actionable case statuses');
  assert.equal(await priority.locator('a[href="/cases?status=needs_info"]').count(),1);
  assert.equal(await priority.locator('a[href="/cases?status=draft"]').count(),1);
  assert.equal(await priority.locator('a[href="/follow-ups"]').count(),0,'Creditor must not receive staff actions');
  const order=await creditor.evaluate(()=>({priority:document.querySelector('.dashboard-priority').getBoundingClientRect().top,report:document.querySelector('.dashboard-report-strip').getBoundingClientRect().top}));
  assert.ok(order.priority<order.report,'Actionable work must precede reporting shortcuts');
  await creditor.screenshot({ path: 'browser-audit-results/creditor-dashboard.png', fullPage: true });
  step='dashboard retry after a server failure';
  const summaryPattern='**/api/v1/dashboard/summary';
  await creditor.route(summaryPattern,route=>route.fulfill({status:503,json:{error:'Fixture: summary unavailable.'}}));
  await creditor.reload();
  await creditor.getByRole('alert').filter({hasText:'Fixture: summary unavailable.'}).waitFor();
  await creditor.unroute(summaryPattern);
  await creditor.getByRole('button',{name:'Retry',exact:true}).click();
  await creditor.locator('.metrics-grid').waitFor();
  log('Dashboard recovers from an HTTP 503 via Retry');


  step = 'support request intake and navigation';
  const supportSubject='Browser audit request '+Date.now();
  await creditor.getByRole('navigation',{name:'Main navigation'})
    .getByRole('link',{name:'Help & support'}).click();
  await creditor.getByRole('heading',{name:'Help & support',exact:true}).waitFor();
  const supportHeaderLayout=await creditor.locator('.support-layout').evaluate(root=>{
    const headers=[...root.querySelectorAll('.support-panel-head')].map(el=>{
      const r=el.getBoundingClientRect(),icon=el.querySelector('.support-heading-icon').getBoundingClientRect(),
        heading=el.querySelector('h2').getBoundingClientRect();
      return {top:r.top,height:r.height,left:r.left,iconRight:icon.right,headingLeft:heading.left,
        titleTop:heading.top,titleBottom:heading.bottom};
    });
    return {headers,overflow:document.documentElement.scrollWidth>window.innerWidth+2};
  });
  assert.equal(supportHeaderLayout.headers.length,2,'Support cards should share a header component');
  assert.ok(Math.abs(supportHeaderLayout.headers[0].top-supportHeaderLayout.headers[1].top)<3,
    'Support cards must align vertically');
  assert.ok(Math.abs(supportHeaderLayout.headers[0].height-supportHeaderLayout.headers[1].height)<3,
    'Support card headers should have the same height');
  for(const header of supportHeaderLayout.headers)
    assert.ok(header.iconRight+6<header.headingLeft,'Support icon must not overlap heading');
  assert.equal(supportHeaderLayout.overflow,false,'Support cards must not overflow the viewport');
  await creditor.getByText('No requests yet').waitFor();
  await assertEmptyStateLayout(creditor,'.support-list-state','.support-empty-icon','strong','p');
  await creditor.getByLabel('Subject').fill(supportSubject);
  await creditor.getByLabel('Describe the issue')
    .fill('This is a fictional browser audit request. No real customer data is involved.');
  await creditor.getByRole('button',{name:'Send support request'}).click();
  await creditor.getByRole('heading',{name:supportSubject}).waitFor();
  await creditor.screenshot({path:'browser-audit-results/creditor-support.png',fullPage:true});
  await creditor.goto(base+'/dashboard',{waitUntil:'domcontentloaded'});
  log('Creditors can submit and track private support requests');

  step = 'workspace navigation and account permissions';
  const accountLink = creditor.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: /Account & access/i });
  await accountLink.click();
  await creditor.getByRole('heading', { name: 'Account & access', exact: true }).waitFor();
  await creditor.getByRole('heading', { name: 'What you can do' }).waitFor();
  assert.equal(await creditor.getByRole('button', { name: 'Sign out', exact: true }).count(), 1, 'Sign-out should be clearly labelled');
  assert.equal(await creditor.locator('.workspace-identity').getAttribute('role'), null, 'Workspace identity must not pretend to be a control');
  const displayName=creditor.getByLabel('Display name');
  const originalName=await displayName.inputValue();
  await displayName.fill('Sample Account Reviewer');
  await creditor.getByRole('button',{name:'Save display name'}).click();
  await creditor.getByText('Display name saved.').waitFor();
  await creditor.reload();
  await creditor.getByRole('heading',{name:'Sample Account Reviewer'}).waitFor();
  await displayName.fill(originalName);
  await creditor.getByRole('button',{name:'Save display name'}).click();
  await creditor.getByText('Display name saved.').waitFor();
  await creditor.screenshot({ path: 'browser-audit-results/account-access.png', fullPage: true });
  assert.equal(await creditor.locator('.main-content a[href="/cases"], .main-content a[href="/cases/new"]').count(),0,
    'Account settings must not contain unrelated case creation or register shortcuts');
  await creditor.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'All cases',exact:true}).click();
  await creditor.getByRole('heading', { name: 'All cases', exact: true }).waitFor();

  await creditor.goto(base + '/dashboard', { waitUntil: 'domcontentloaded' });
  await creditor.locator('.status-breakdown-row').first().waitFor();
  const firstFilter = creditor.locator('.status-breakdown-row').first();
  const targetUrl = await firstFilter.getAttribute('href');
  assert.ok(targetUrl?.startsWith('/cases?status='), 'Status breakdown must link to a real filter');
  const selectedStatus = new URL(targetUrl, base).searchParams.get('status');
  await firstFilter.click();
  await creditor.getByRole('heading', { name: 'All cases', exact: true }).waitFor();
  await creditor.waitForFunction(s => document.querySelector('select[aria-label="Filter by status"]')?.value === s, selectedStatus);
  // URL-driven filters must update after client-side changes and browser history navigation.
  await creditor.getByLabel('Filter by status').selectOption('draft');
  await creditor.waitForURL(/\/cases\?status=draft$/);
  await creditor.getByRole('button', { name: 'Clear filters' }).first().click();
  await creditor.waitForURL(/\/cases$/);
  assert.equal(await creditor.getByLabel('Filter by status').inputValue(),'all');
  // New reporting controls remain URL-driven and exports obey the same filters.
  await creditor.getByLabel('Sort cases').selectOption('due');
  await creditor.waitForURL(/\/cases\?sort=due$/);
  await creditor.getByLabel('Sort cases').selectOption('amount');
  await creditor.waitForURL(/\/cases\?sort=amount$/);
  const downloadPromise=creditor.waitForEvent('download');
  await creditor.getByRole('button',{name:/Export CSV/i}).click();
  const report=await downloadPromise;
  assert.equal(report.suggestedFilename(),'collectdesk-cases.csv');
  await creditor.getByLabel('Sort cases').selectOption('updated');
  await creditor.waitForURL(/\/cases$/);
  log('Case register sorting and authorized CSV downloads work');
  await creditor.goto(base + '/cases?status=submitted', { waitUntil: 'domcontentloaded' });
  await creditor.getByLabel('Filter by status').waitFor();
  assert.equal(await creditor.getByLabel('Filter by status').inputValue(),'submitted');
  await creditor.getByRole('searchbox',{name:'Search cases'}).fill('zz-no-matching-case-ui-audit-987');
  await creditor.getByRole('heading',{name:'No matching cases'}).waitFor();
  await assertPlainCaseEmptyState(creditor);
  await creditor.screenshot({path:'browser-audit-results/cases-empty-desktop.png',fullPage:true});
  await creditor.locator('.cases-empty-filter').getByRole('button',{name:'Clear filters'}).click();
  log('Account access, empty-state alignment and URL-synchronized case filtering work');

  step = 'creditor login and case creation';
  await creditor.goto(base + '/cases/new', { waitUntil: 'domcontentloaded' });
  await creditor.locator('input[name="debtorName"]').fill('Browser Audit Fictional Supplies');
  await creditor.reload();
  await creditor.getByText('Recovered your unfinished invoice from this tab.').waitFor();
  assert.equal(await creditor.locator('input[name="debtorName"]').inputValue(),'Browser Audit Fictional Supplies');
  await creditor.goto(base+'/cases',{waitUntil:'domcontentloaded'});
  await creditor.getByRole('button',{name:'New case',exact:true}).click();
  await creditor.getByRole('dialog',{name:'New case'}).getByText('Recovered your unfinished invoice from this tab.').waitFor();
  assert.equal(await creditor.locator('input[name="debtorName"]').inputValue(),'Browser Audit Fictional Supplies');
  const invoiceNo = 'AUDIT-' + Date.now();
  await creditor.locator('input[name="invoiceNo"]').fill(invoiceNo);
  await creditor.locator('input[name="issueDate"]').fill('2026-01-01');
  await creditor.locator('input[name="dueDate"]').fill('2099-12-31');
  await creditor.locator('input[name="amount"]').fill('1000.00');
  await creditor.getByRole('button', { name: /Submit for review/i }).click();
  await creditor.getByRole('alert').getByText(/Only overdue invoices can be submitted/i).waitFor();
  assert.match(creditor.url(), /\/cases$/, 'Rejected future-due invoice must remain in the register');
  await creditor.getByRole('dialog',{name:'New case'}).waitFor();
  await creditor.locator('input[name="dueDate"]').fill('2026-02-01');
  await creditor.locator('input[name="amount"]').fill('1000.00');
  await creditor.locator('textarea[name="description"]').fill('Fictional QA record; do not contact a real debtor.');
  await creditor.getByRole('button',{name:'Save draft',exact:true}).click();
  await creditor.waitForURL(/\/cases\/[0-9a-f]{24}(?:\?.*)?$/i);
  const caseUrl = creditor.url();
  await statusIs(creditor,'Draft');
  if(process.env.AUDIT_SAMPLE_EVIDENCE==='true'){
    const attachment='fictional-invoice.pdf';
    await creditor.getByLabel(/Add a sample PDF/i).setInputFiles({
      name:attachment,mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% Fictional QA sample\n%%EOF\n')
    });
    await creditor.getByRole('button',{name:'Upload sample'}).click();
    await creditor.getByText('Synthetic PDF added to this case.').waitFor();
    const download=creditor.waitForEvent('download');
    await creditor.getByRole('link',{name:'Download '+attachment}).click();
    const downloaded=await download;
    assert.equal(downloaded.suggestedFilename(),'collectdesk-sample-evidence.pdf');
    assert.match(await fs.readFile(await downloaded.path(),'utf8'),/Fictional QA sample/);
    creditor.once('dialog',dialog=>dialog.accept());
    await creditor.getByRole('button',{name:'Delete '+attachment}).click();
    await creditor.getByText('Synthetic PDF removed.').waitFor();
    log('Creditor uploaded, downloaded and confirmed deletion of a synthetic draft attachment');
  }
  await creditor.getByRole('button',{name:'Submit for review'}).click();
  await statusIs(creditor, 'Submitted');
  log('Creditor created and submitted an overdue fictional invoice through the UI');

  step = 'admin review and assignment';
  const admin = await session('admin@demo.collectdesk.test');
  step='administrator staff-invitation workspace';
  await admin.goto(base+'/staff',{waitUntil:'domcontentloaded'});
  await admin.getByRole('heading',{name:'Staff invitations',exact:true}).waitFor();
  await admin.getByRole('heading',{name:'Invite an operator'}).waitFor();
  await admin.getByRole('button',{name:'Send operator invitation'}).waitFor();
  assert.equal(await admin.getByRole('link',{name:'Staff invitations'}).count(),1,
    'Administrator should have exactly one staff-management navigation link');
  assert.equal(await creditor.getByRole('link',{name:'Staff invitations'}).count(),0,
    'Creditor sidebar must not show staff invitation management');
  log('Only administrators see staff invitation management in the workspace');
  step='administrator support triage';
  await admin.goto(base+'/support',{waitUntil:'domcontentloaded'});
  const incoming=admin.locator('.support-ticket').filter({hasText:supportSubject});
  await incoming.getByRole('heading',{name:supportSubject}).waitFor();
  await incoming.locator('select').selectOption('resolved');
  await incoming.locator('textarea').fill('The team verified the sample request and provided a resolution.');
  await incoming.getByRole('button',{name:'Save update'}).click();
  await incoming.locator('.support-pill-resolved').waitFor();
  await creditor.goto(base+'/support',{waitUntil:'domcontentloaded'});
  const tracked=creditor.locator('.support-ticket').filter({hasText:supportSubject});
  await tracked.locator('.support-resolution p').waitFor();
  assert.equal(await tracked.locator('.support-resolution p').innerText(),
    'The team verified the sample request and provided a resolution.');
  // Return to the case before subsequent receipt/privacy assertions.
  await creditor.goto(caseUrl,{waitUntil:'domcontentloaded'});
  await statusIs(creditor,'Submitted');
  log('Admin resolution is visible to the original requester');
  step = 'admin review and assignment';
  await admin.goto(caseUrl, { waitUntil: 'domcontentloaded' });
  await statusIs(admin, 'Submitted');
  await admin.getByLabel('Review decision').selectOption('request_info');
  await admin.locator('.actions-panel textarea').first().fill('Please add a fictional purchase order reference.');
  await admin.getByRole('button',{name:/Save review decision/i}).click();
  await statusIs(admin,'Needs Info');
  await creditor.reload();
  await statusIs(creditor,'Needs Info');
  await creditor.getByRole('button',{name:'Edit draft details'}).click();
  await creditor.locator('.edit-panel textarea').first().fill('Sample invoice confirmed against fictional purchase order PO-572.');
  await creditor.getByRole('button',{name:'Save changes'}).click();
  await creditor.getByText('Draft updated successfully.').waitFor();
  await creditor.getByRole('button',{name:'Submit for review'}).click();
  await statusIs(creditor,'Submitted');
  await admin.reload();
  await statusIs(admin,'Submitted');
  await admin.locator('.actions-panel textarea').first().fill('Approved fictional claim for UI audit.');
  await admin.getByRole('button', { name: /Save review decision/i }).click();
  await statusIs(admin, 'Accepted');
  await admin.getByRole('button', { name: /Assign case/i }).click();
  await statusIs(admin, 'In Progress');
  log('Admin accepted and assigned the case');

  step = 'admin hold and resume controls';
  await admin.getByText('Change case status',{exact:true}).click();
  await admin.getByRole('button', { name: 'Place on hold' }).click();
  await admin.getByLabel('Reason for placing on hold').fill('Waiting for fictional supporting documents');
  await admin.getByRole('button', { name: 'Confirm hold' }).click();
  await statusIs(admin, 'On Hold');
  await admin.getByRole('button', { name: 'Resume case' }).click();
  await admin.getByLabel('Reason for resuming').fill('Fictional documents received');
  await admin.getByRole('button', { name: 'Confirm resume' }).click();
  await statusIs(admin, 'In Progress');
  log('Administrator held and resumed an assigned case with documented reasons');

  step = 'operator visibility and updates';
  const operator = await session('operator@demo.collectdesk.test');
  await operator.goto(caseUrl, { waitUntil: 'domcontentloaded' });
  await statusIs(operator, 'In Progress');
  await operator.getByRole('link',{name:'Manage follow-up'}).waitFor();
  assert.equal(await operator.getByText('Record a receipt',{exact:true}).count(),0,'Operator must not see receipt controls');
  await operator.getByRole('textbox', { name: 'Add case activity' }).fill('Private browser audit internal note');
  await operator.getByLabel('Visibility').selectOption('internal');
  await operator.getByRole('button', { name: /Post update/i }).click();
  await operator.getByText('Private browser audit internal note').waitFor();
  await operator.getByRole('textbox', { name: 'Add case activity' }).fill('Public browser audit progress update');
  await operator.getByLabel('Visibility').selectOption('creditor');
  await operator.getByRole('button', { name: /Post update/i }).click();
  await operator.getByText('Public browser audit progress update').waitFor();
  log('Assigned operator posted public and internal activity');
  await admin.goto(base+'/operations',{waitUntil:'domcontentloaded'});
  await admin.getByRole('heading',{name:'Current operator workload'}).waitFor();
  await admin.getByRole('heading',{name:'API service health'}).waitFor();
  await admin.getByRole('link',{name:/Unassigned active cases/}).click();
  await admin.getByLabel('Filter active workload').waitFor();
  assert.equal(await admin.getByLabel('Filter active workload').inputValue(),'unassigned');
  await admin.goto(caseUrl,{waitUntil:'domcontentloaded'});
  await statusIs(admin,'In Progress');
  await operator.getByLabel('Follow-up date').fill('2099-01-01');
  await operator.getByLabel('Internal next action').fill('Browser QA next action');
  await operator.getByRole('button',{name:'Schedule follow-up'}).click();
  await operator.getByText('Follow-up scheduled.',{exact:true}).waitFor();
  await operator.goto(base+'/follow-ups',{waitUntil:'domcontentloaded'});
  await operator.getByText('Browser QA next action',{exact:true}).waitFor();
  await operator.getByText('Browser QA next action',{exact:true}).click();
  await operator.getByLabel('Follow-up outcome').fill('Browser QA completed');
  await operator.getByRole('button',{name:'Complete follow-up'}).click();
  await operator.getByText('Follow-up completed.',{exact:true}).waitFor();
  await creditor.goto(base+'/reports',{waitUntil:'domcontentloaded'});
  await creditor.getByRole('heading',{name:'Monthly recovery movements'}).waitFor();
  assert.equal(await creditor.locator('a[href="/follow-ups"]').count(),0,'creditor cannot see staff queue navigation');

  step = 'notification center activity and read-state QA';
  await creditor.goto(base+'/notifications',{waitUntil:'domcontentloaded'});
  await creditor.getByRole('heading',{name:'Activity updates',exact:true}).waitFor();
  await creditor.getByText('Public browser audit progress update').waitFor();
  assert.equal(await creditor.getByText('Private browser audit internal note').count(),0,
    'Creditor notification feed must not leak private operator notes');
  await creditor.getByRole('button',{name:'Unread only'}).click();
  await creditor.getByText('Public browser audit progress update').waitFor();
  const unreadResponse=await creditor.request.get(base+'/api/v1/notifications?unread=1');
  assert.equal(unreadResponse.status(),200,'Unread notification filter should use authenticated API');
  const unreadPayload=await unreadResponse.json();
  assert.ok(unreadPayload.notifications.every(update=>update.unread),
    'Unread-only API must never return read updates');
  await creditor.getByRole('button',{name:'Mark all read'}).click();
  await creditor.getByText("You're all caught up").waitFor();
  const afterRead=await creditor.request.get(base+'/api/v1/notifications?unread=1');
  assert.equal((await afterRead.json()).notifications.length,0);
  await creditor.getByRole('button',{name:'View all updates'}).click();
  await creditor.getByText('Public browser audit progress update').waitFor();
  await creditor.reload();
  await creditor.getByText('Public browser audit progress update').waitFor();
  await creditor.screenshot({path:'browser-audit-results/creditor-notifications.png',fullPage:true});
  await creditor.goto(caseUrl,{waitUntil:'domcontentloaded'});

  await admin.goto(base+'/notifications',{waitUntil:'domcontentloaded'});
  await admin.getByText('Private browser audit internal note').waitFor();
  await admin.screenshot({path:'browser-audit-results/admin-notifications.png',fullPage:true});
  await admin.goto(caseUrl,{waitUntil:'domcontentloaded'});

  await operator.goto(base+'/notifications',{waitUntil:'domcontentloaded'});
  await operator.getByRole('heading',{name:'Activity updates',exact:true}).waitFor();
  await operator.getByText('Case assigned to Jordan Lee.').first().waitFor();
  assert.equal(await operator.getByText('Public browser audit progress update').count(),0,
    'Operator should not be notified about own actions');
  log('Notifications filter correctly, enforce role privacy and persist read state');

  step = 'tenant privacy';
  const otherCreditor = await session('creditor2@demo.collectdesk.test');
  await otherCreditor.goto(caseUrl, { waitUntil: 'domcontentloaded' });
  await otherCreditor.getByText('Case not found.').first().waitFor();
  log('Another creditor organization cannot open the case');
  await otherCreditor.goto(base+'/notifications',{waitUntil:'domcontentloaded'});
  await otherCreditor.getByRole('heading',{name:'Activity updates',exact:true}).waitFor();
  await otherCreditor.getByRole('button',{name:'Unread only'}).waitFor();
  assert.equal(await otherCreditor.getByText('Public browser audit progress update').count(),0,
    'Unrelated tenant must never receive another creditor notification');
  await otherCreditor.screenshot({path:'browser-audit-results/other-tenant-notifications.png',fullPage:true});

  step = 'internal note privacy and verified receipts';
  await creditor.reload();
  await creditor.getByText('Public browser audit progress update').waitFor();
  const privateVisible = await creditor.getByText('Private browser audit internal note').count();
  assert.equal(privateVisible, 0, 'Internal staff note leaked to creditor UI');
  await admin.reload();
  await admin.getByText('Record a receipt',{exact:true}).click();
  await admin.getByLabel('Amount (INR)').fill('250');
  await admin.getByLabel('Evidence reference').fill('AUDIT-RECEIPT-001');
  await admin.getByRole('button', { name: /Record pending receipt/i }).click();
  await admin.locator('.receipt-row .status').filter({ hasText: 'Awaiting verification' }).waitFor();
  await admin.getByLabel('Amount (INR)').fill('10');
  await admin.getByLabel('Evidence reference').fill('AUDIT-REJECT-PENDING');
  await admin.getByRole('button', { name: /Record pending receipt/i }).click();
  const wrongReceipt=admin.locator('.receipt-row').filter({hasText:'AUDIT-REJECT-PENDING'});
  await wrongReceipt.getByRole('button', {name:'Reject pending'}).click();
  await wrongReceipt.getByLabel('Reason for rejecting pending receipt').fill('Incorrect fictional reference');
  await wrongReceipt.getByRole('button', {name:'Confirm pending rejection'}).click();
  await wrongReceipt.getByText('Rejected', {exact:true}).waitFor();
  let verificationPrompt='';
  admin.once('dialog',async dialog=>{verificationPrompt=dialog.message();await dialog.dismiss();});
  await admin.getByRole('button', { name: 'Verify', exact: true }).click();
  assert.match(verificationPrompt,/verified recovery ledger/);
  await admin.locator('.receipt-row .status').filter({hasText:'Awaiting verification'}).waitFor();
  admin.once('dialog',dialog=>dialog.accept());
  await admin.getByRole('button', { name: 'Verify', exact: true }).click();
  await admin.getByText('Verified', { exact: true }).last().waitFor();
  await creditor.reload();
  await creditor.getByText('Public browser audit progress update').waitFor();
  const figures = await creditor.locator('.detail-metrics').innerText();
  assert.match(figures, /250/);
  assert.match(figures, /50/);
  await creditor.screenshot({ path: 'browser-audit-results/verified-case.png', fullPage: true });
  log('Creditor sees public updates and verified recovery, but not internal notes');

  step = 'receipt correction and case closure controls';
  await admin.getByRole('button', { name: 'Correct receipt' }).click();
  await admin.getByLabel('Reason for correction').fill('Correcting the fictional test receipt');
  await admin.getByLabel('I understand this creates a separate reversing ledger entry').check();
  await admin.getByRole('button', { name: 'Reverse verified entry' }).click();
  await admin.locator('.receipt-row').filter({hasText:'(reversal)'}).waitFor();
  await admin.getByRole('button',{name:'Run reconciliation'}).click();
  await admin.getByText('No discrepancies detected by this check.',{exact:true}).waitFor();
  assert.equal(await creditor.getByRole('button',{name:'Run reconciliation'}).count(),0,'creditors must not see admin reconciliation');
  assert.equal(await admin.getByRole('button', { name: 'Correct receipt' }).count(),0,
    'A verified receipt must not offer a second reversal');
  await creditor.reload();
  assert.match(await creditor.locator('.detail-metric').nth(1).locator('b').innerText(), /0(?:\.00)?/,
    'Creditor recovery should reflect corrected receipt');
  await admin.getByText('Change case status',{exact:true}).click();
  await admin.getByRole('button', { name: 'Close case' }).click();
  await admin.getByLabel('Reason for closing').fill('Fictional workflow finished with remaining outstanding principal');
  await admin.getByLabel('I understand closure is final and may leave an outstanding balance').check();
  await admin.getByRole('button', { name: 'Confirm closure' }).click();
  await statusIs(admin, 'Closed');
  await creditor.reload();
  await statusIs(creditor, 'Closed');
  log('Admin corrected a verified receipt and closed the case with an audit reason');

  step = 'mobile layout navigation';
  const mobile = await session('creditor@demo.collectdesk.test', true);
  await mobile.goto(base+'/notifications',{waitUntil:'domcontentloaded'});
  await mobile.getByRole('button',{name:'Unread only'}).waitFor();
  await mobile.getByRole('button',{name:'All updates'}).click();
  await mobile.getByRole('heading',{name:'Recent activity'}).waitFor();
  await mobile.screenshot({path:'browser-audit-results/mobile-notifications.png',fullPage:true});
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,
    'Activity feed should not overflow mobile viewport');
  const navTrigger=mobile.locator('button[aria-label="Open menu"]');
  assert.equal(await mobile.locator('#workspace-sidebar').isVisible(),false,'Closed navigation must be hidden from keyboard and visual access');
  await navTrigger.click();
  assert.equal(await navTrigger.getAttribute('aria-expanded'),'true',
    'Mobile menu must announce its expanded state');
  const navDialog=mobile.getByRole('dialog',{name:'Workspace navigation'});
  await navDialog.waitFor();
  await mobile.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Close navigation');
  assert.equal(await mobile.locator('main.main').evaluate(el=>el.inert),true,'Background must be inert while navigation is open');
  await mobile.locator('.sidebar-signout').focus();
  await mobile.keyboard.press('Tab');
  assert.ok(await navDialog.evaluate(el=>el.contains(document.activeElement)),'Tab must stay inside navigation');
  await mobile.keyboard.press('Shift+Tab');
  assert.ok(await navDialog.evaluate(el=>el.contains(document.activeElement)),'Reverse Tab must stay inside navigation');
  await mobile.keyboard.press('Escape');
  assert.equal(await navTrigger.getAttribute('aria-expanded'),'false',
    'Escape must close the mobile menu');
  assert.equal(await mobile.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Open menu',
    'Escape should return keyboard focus to the menu button');
  await navTrigger.click();
  await mobile.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: /All cases/i }).click();
  await mobile.getByRole('heading', { name: 'All cases', exact: true }).waitFor();
  await mobile.locator('.loading-panel').waitFor({ state: 'hidden' });
  const mobileCount = Number(await mobile.locator('.case-list-title h3 span').innerText());
  assert.ok(mobileCount > 0, 'Mobile case register did not load any demo records');
  await mobile.getByRole('searchbox',{name:'Search cases'}).fill('zz-no-matching-case-ui-audit-987');
  await mobile.getByRole('heading',{name:'No matching cases'}).waitFor();
  await assertPlainCaseEmptyState(mobile);
  await mobile.screenshot({path:'browser-audit-results/cases-empty-mobile.png',fullPage:true});
  await mobile.locator('.cases-empty-filter').getByRole('button',{name:'Clear filters'}).click();
  await mobile.locator('.cases-table tbody tr').first().waitFor();
  const pageOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(pageOverflow, false, 'Mobile page has unintended horizontal overflow');
  const firstMobileCard = mobile.locator('.cases-table tbody tr').first();
  const mobileInvoiceLayout=await firstMobileCard.locator('td').first().evaluate(cell=>{
    const link=cell.querySelector('.table-case');
    const meta=cell.querySelector('.table-muted');
    const outer=cell.getBoundingClientRect(),code=link.getBoundingClientRect(),invoice=meta.getBoundingClientRect();
    return {display:getComputedStyle(cell).display,left:outer.left,width:outer.width,codeLeft:code.left,
      codeRight:code.right,invoiceRight:invoice.right};
  });
  assert.equal(mobileInvoiceLayout.display,'grid','Mobile case/invoice cell needs an explicit two-column grid');
  assert.ok(mobileInvoiceLayout.codeLeft>mobileInvoiceLayout.left+mobileInvoiceLayout.width*.28,
    'Mobile case ID must not overlap the Case / invoice label');
  assert.ok(mobileInvoiceLayout.codeRight<=mobileInvoiceLayout.left+mobileInvoiceLayout.width+2,
    'Mobile case ID extends beyond its card');
  assert.ok(mobileInvoiceLayout.invoiceRight<=mobileInvoiceLayout.left+mobileInvoiceLayout.width+2,
    'Mobile invoice number extends beyond its card');
  const cardBounds = await firstMobileCard.evaluate(node => {
    const rect=node.getBoundingClientRect();
    return { width:rect.width, right:rect.right, viewport:window.innerWidth };
  });
  assert.ok(cardBounds.right <= cardBounds.viewport + 2, 'Mobile case card extends beyond the viewport');
  assert.equal(await firstMobileCard.locator('td[data-label]').count(), 6, 'Mobile case card omits key fields');
  await firstMobileCard.getByRole('link', { name: /View case/i }).waitFor();
  await mobile.screenshot({ path: 'browser-audit-results/mobile-cases.png', fullPage: true });
  await firstMobileCard.getByRole('link', { name: /View case/i }).click();
  await mobile.getByRole('heading', { name: 'Case details', exact: true }).waitFor();
  log('Mobile cases show all fields as cards with a functioning View action');
  console.log('All browser audit scenarios passed. Screenshots saved in browser-audit-results/.');
} catch (error) {
  console.error('FAIL browser audit at step "' + step + '":', error.stack || String(error));
  for (const [index, context] of sessions.entries()) {
    try {
      const page = context.pages()[0];
      if (page) await page.screenshot({ path: 'browser-audit-results/failure-' + index + '.png', fullPage: true });
    } catch {}
  }
  process.exitCode = 1;
} finally {
  await Promise.all(sessions.map(context => context.close()));
  await browser.close();
}
