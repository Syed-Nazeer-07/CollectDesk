/** Measure actual page overflow across supported layouts on a local fictional database. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';

const base='http://localhost:3000';
const password=process.env.DEMO_SEED_PASSWORD;
assert.ok(password,'Set DEMO_SEED_PASSWORD for the local fixture.');
const browser=await chromium.launch();
const output='browser-audit-results/layout';
await fs.mkdir(output,{recursive:true});
const failures=[];
const viewports=[
  {width:360,height:800},{width:390,height:844},{width:768,height:1024},
  {width:1366,height:768},{width:1707,height:960},{width:1920,height:1080},
  {width:2560,height:1440},{width:3440,height:1440},{width:3840,height:2160}
];
let checks=0;
try {
  const context=await browser.newContext({reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror',error=>failures.push(error.message));
  const roles=[
    ['public',[['/','.lp-hero'],['/login','.auth-form, .auth-field'],['/signup','.auth-unavailable, .auth-field'],['/forgot-password','.auth-unavailable, .auth-form'],['/reset-password?token=layout-test-only','.auth-card'],['/signup/verify?token=layout-test-only','.auth-card'],['/staff/activate?token=layout-test-only','.staff-activation-card']]],
    ['creditor',[['/dashboard','.metrics-grid'],['/reports','.report-table'],['/cases','.cases-table'],['/cases/new','.new-case-form'],['/account','.profile-form'],['/support','.support-form'],['/notifications','[aria-label="Filter activity updates"]']]],
    ['admin',[['/dashboard','.metrics-grid'],['/cases','.cases-table'],['/staff','.staff-form'],['/follow-ups','.ops-metrics'],['/reports','.report-table'],['/operations','.health-grid']]],
    ['operator',[['/dashboard','.metrics-grid'],['/cases','.cases-table'],['/follow-ups','.ops-metrics'],['/reports','.report-table']]]
  ];
  for (const [role,routes] of roles){
    if(role!=='public'){
      const login=await context.request.post(base+'/api/v1/auth/login',{
        headers:{Origin:base},data:{email:role+'@demo.collectdesk.test',password}
      });
      assert.equal(login.status(),200);
      {
        const result=await context.request.get(base+'/api/v1/cases?limit=1');
        const {cases}=await result.json();
        assert.ok(cases.length>0,'Seeded '+role+' must have accessible cases');
        routes.push(['/cases/'+cases[0].id,'.detail-head']);
      }
    }
    for(const [route,ready] of routes){
      await page.goto(base+route,{waitUntil:'domcontentloaded'});
      await page.locator(ready).first().waitFor({timeout:10000});
      for(const theme of ['light','dark']){
        await page.evaluate(theme=>localStorage.setItem('cd-theme',theme),theme);
        await page.reload({waitUntil:'domcontentloaded'});
        await page.locator(ready).first().waitFor();
        await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
        const sizes=route==='/'?[...viewports,{width:390,height:640},{width:844,height:390},{width:1280,height:600}]:viewports;
        for(const {width,height} of sizes){
          await page.setViewportSize({width,height});
          if(role==='public'&&['/','/login','/signup'].includes(route)){
            const artwork=await page.locator('.lp-hero-art,.lp-hero-image,.story-visual,.story-image').count();
            if(artwork!==0) failures.push({route,theme,width,height,artwork});
          }
          if(route==='/'){
            await page.waitForFunction(()=>document.querySelector('#orbit')?.classList.contains('lp-orbit-ready'));
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            const orbitFit=await page.locator('#orbit').evaluate(el=>{
              const r=el.getBoundingClientRect();
              return Array.from(el.querySelectorAll('.lp-chip')).every(chip=>{
                const c=chip.getBoundingClientRect();return c.left>=r.left-1&&c.right<=r.right+1&&c.top>=r.top-1&&c.bottom<=r.bottom+1;
              });
            });
            if(!orbitFit)failures.push({route,theme,width,height,orbit:'Labels exceed orbit bounds'});
            if(await page.locator('.lp-orbit-toggle').isVisible()||await page.locator('#orbit').evaluate(el=>el.classList.contains('lp-orbit-running')))failures.push({route,theme,width,height,orbit:'Reduced motion should not rotate'});
            await page.evaluate(()=>document.querySelector('#stage-5')?.scrollIntoView({behavior:'instant',block:'start'}));
            await page.waitForFunction(()=>document.querySelector('.lp-panel[data-i="5"]')?.classList.contains('lp-on'));
            const fit=await page.locator('.lp-panel[data-i="5"]').evaluate(el=>({overflow:el.scrollWidth-el.clientWidth,verticalOverflow:el.scrollHeight-el.clientHeight}));
            if(fit.verticalOverflow>2)failures.push({route,theme,width,height,stageVertical:fit.verticalOverflow});
            const arrangement=await page.locator('.lp-stages').evaluate(el=>{
              const card=el.querySelector('.lp-visual').getBoundingClientRect();
              const stage=el.querySelector('#stage-5').getBoundingClientRect();
              const heading=el.querySelector('#stage-5 h3').getBoundingClientRect();
              return {columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,overlap:card.left<heading.right&&card.right>heading.left&&card.bottom>heading.top&&card.top<heading.bottom,stageTop:stage.top,cardBottom:card.bottom};
            });
            if(width>=600&&width<=900&&width>height&&arrangement.columns!==2)failures.push({route,theme,width,height,layout:'Landscape preview must use two columns'});
            if(arrangement.overlap)failures.push({route,theme,width,height,layout:'Preview covers the active stage heading'});

            if(fit.overflow>1)failures.push({route,theme,width,height,stage:fit});
            await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          }
          const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
          if(role!=='public'&&width>=1366){
            const rail=await page.locator('.sidebar').evaluate(el=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el.querySelector('.nav-link')).color}));
            if(rail.background!=='rgb(32, 32, 32)'||rail.text==='rgb(32, 32, 32)')failures.push({route,theme,width,rail});
          }
          if(overflow>1) failures.push({route,theme,width,height,overflow});
          // Large-screen coverage is not just an overflow check: verify the
          // layout actually grows and forms retain a readable bounded width.
          if(width>=2560){
            if(route==='/'){
              const layout=await page.locator('.lp-hero-copy').evaluate(el=>{
                const rect=el.getBoundingClientRect();
                const preview=document.querySelector('.lp-dash').getBoundingClientRect();
                return {width:rect.width,offset:Math.abs(rect.left+rect.width/2-innerWidth/2),previewWidth:preview.width};
              });
              if(layout.width<1000||layout.offset>2||layout.previewWidth<1100) failures.push({route,theme,width,height,layout});
            }else if(role==='public'&&['/login','/signup'].includes(route)){
              const layout=await page.locator('.login-layout').evaluate(el=>({
                columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,
                story:el.querySelector('.story-content').getBoundingClientRect().width,
                form:el.querySelector('.login-card').getBoundingClientRect().width
              }));
              if(layout.columns!==2||layout.story<500||layout.story>720||layout.form<500||layout.form>620) failures.push({route,theme,width,height,layout});
            }else if(role!=='public'){
              const content=await page.locator('.main-content').evaluate(el=>el.getBoundingClientRect().width);
              if(content<1900||content>2161) failures.push({route,theme,width,height,content});
            }
          }
          if(route.startsWith('/cases/')&&route!=='/cases/new'&&width<=650){
            const amount=await page.locator('.detail-amount strong').evaluate(el=>{
              const range=document.createRange();range.selectNodeContents(el);
              return {lines:range.getClientRects().length,overflow:el.scrollWidth-el.clientWidth};
            });
            if(amount.lines!==1||amount.overflow>1)failures.push({route,theme,width,amount});
          }
          if(route==='/dashboard'&&width<=820){
            const grid=await page.locator('.metrics-grid').evaluate(el=>({columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,overflow:el.scrollWidth>el.clientWidth+1}));
            if(grid.columns!==2||grid.overflow)failures.push({route,theme,width,grid});
          }
          checks++;
          if([390,1366,2560,3440].includes(width)){
            const slug=role+'-'+(route.startsWith('/cases/')&&route!=='/cases/new'?'case-detail':route.split('?')[0].replaceAll('/','-').slice(1)||'landing');
            await page.screenshot({path:output+'/'+slug+'-'+theme+'-'+width+'.png',animations:'disabled'});
          }
        }
      }
    }
    if(role==='creditor'){
      await page.goto(base+'/cases',{waitUntil:'domcontentloaded'});
      for(const theme of ['light','dark']){
        await page.evaluate(theme=>localStorage.setItem('cd-theme',theme),theme);
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
        for(const {width,height} of viewports){
          await page.setViewportSize({width,height});
          await page.getByRole('button',{name:'New case',exact:true}).click();
          const dialog=page.getByRole('dialog',{name:'New case'});
          await dialog.waitFor();
          const fits=await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1});
          if(!fits)failures.push({route:'case-intake-dialog',theme,width});
          checks++;
          if([390,1366,2560,3440].includes(width))await page.screenshot({path:output+'/creditor-intake-dialog-'+theme+'-'+width+'.png',animations:'disabled'});
          await page.keyboard.press('Escape');
          await dialog.waitFor({state:'hidden'});
        }
      }
    }
  }
  console.log(JSON.stringify({checks,failures},null,2));
  assert.equal(failures.length,0,'See routes and dimensions above.');
} finally {
  await browser.close();
}
