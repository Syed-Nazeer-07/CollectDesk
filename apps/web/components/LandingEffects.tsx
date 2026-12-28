'use client';
import {useEffect} from 'react';

/** Landing motion stays local, respects reduced motion and never pauses for pointer hover. */
export default function LandingEffects(){
  useEffect(()=>{
    const root=document.querySelector<HTMLElement>('.lp');
    if(!root)return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const cleanups:Array<()=>void>=[];
    const on=<K extends keyof WindowEventMap>(type:K,fn:()=>void,opts?:AddEventListenerOptions)=>{
      window.addEventListener(type,fn,opts);cleanups.push(()=>window.removeEventListener(type,fn));
    };
    const nav=root.querySelector<HTMLElement>('.lp-nav');
    const links=Array.from(root.querySelectorAll<HTMLAnchorElement>('.lp-nav-link[href^="#"]'));
    const targets=links.map(link=>({link,id:link.hash.slice(1),element:document.getElementById(link.hash.slice(1))}));
    const steps=Array.from(root.querySelectorAll<HTMLElement>('.lp-step'));
    const rail=root.querySelector<HTMLElement>('.lp-steps');
    const panels=Array.from(root.querySelectorAll<HTMLElement>('.lp-visual .lp-panel'));
    const preview=root.querySelector<HTMLElement>('.lp-visual');
    const stageCount=root.querySelector<HTMLElement>('[data-stage-current]');
    const previous=root.querySelector<HTMLAnchorElement>('.lp-stage-prev');
    const next=root.querySelector<HTMLAnchorElement>('.lp-stage-next');
    const setStageLink=(link:HTMLAnchorElement|null,index:number,disabled:boolean)=>{
      if(!link)return;
      link.href='#stage-'+index;
      link.setAttribute('aria-disabled',String(disabled));
      link.tabIndex=disabled?-1:0;
    };
    [previous,next].forEach(link=>{
      if(!link)return;
      const click=(event:MouseEvent)=>{if(link.getAttribute('aria-disabled')==='true')event.preventDefault()};
      link.addEventListener('click',click);cleanups.push(()=>link.removeEventListener('click',click));
    });
    const statement=root.querySelector<HTMLElement>('#statement');
    const words=Array.from(statement?.querySelectorAll<HTMLElement>('.lp-w')??[]);
    let activeSection='',activeStage=-1,lit=-1,scrollFrame=0;
    const setSection=(id:string)=>{
      if(id===activeSection)return;
      activeSection=id;
      targets.forEach(({link,id:target})=>{
        const active=target===id;link.classList.toggle('lp-active',active);
        if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
      });
    };
    const renderScroll=()=>{
      scrollFrame=0;
      const vh=window.innerHeight;
      // A bounded trigger avoids skipping multiple stages on 2K and 4K displays.
      const line=Math.min(300,Math.max(205,vh*.38));
      let section='';
      targets.forEach(({id,element})=>{if(element&&element.getBoundingClientRect().top<=line)section=id});
      // On stacked mobile layouts, the reading line begins below the sticky preview.
      // Desktop keeps its existing bounded reading line and anchor position.
      const stacked=window.matchMedia('(max-width:900px) and (orientation:portrait)').matches||
        window.matchMedia('(max-width:599px)').matches;
      // Use the actual sticky card height, including controls, for short portrait windows.
      const stickyTop=stacked&&preview?parseFloat(getComputedStyle(preview).top)||78:78;
      const stageLine=stacked?Math.min(vh-48,stickyTop+(preview?.offsetHeight??0)+28):line;
      let stage=0;steps.forEach((s,i)=>{if(s.getBoundingClientRect().top<=stageLine)stage=i});
      const r=statement?.getBoundingClientRect();
      const progress=r?Math.min(1,Math.max(0,(vh*.88-r.top)/(r.height+vh*.20))):1;
      const count=motion.matches?words.length:Math.round(progress*words.length);
      nav?.classList.toggle('lp-scrolled',window.scrollY>24);
      const scrollable=document.documentElement.scrollHeight-vh;
      nav?.style.setProperty('--scroll',String(scrollable>0?Math.min(1,window.scrollY/scrollable):0));
      if(rail&&steps.length>1){
        // The rail fills continuously; dots sit at the vertical middle of each stage.
        const box=rail.getBoundingClientRect();
        rail.style.setProperty('--stage-progress',String(Math.min(1,Math.max(0,(stageLine-box.top)/box.height))));
      }
      setSection(section);
      if(stage!==activeStage){
        activeStage=stage;
        steps.forEach((s,i)=>{s.classList.toggle('lp-on',i===stage);s.classList.toggle('lp-done',i<=stage)});
        panels.forEach((p,i)=>{p.classList.toggle('lp-on',i===stage);p.setAttribute('aria-hidden',String(i!==stage))});
        if(stageCount)stageCount.textContent=String(stage+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0');
        setStageLink(previous,Math.max(0,stage-1),stage===0);
        setStageLink(next,Math.min(steps.length-1,stage+1),stage===steps.length-1);
      }
      if(count!==lit){lit=count;words.forEach((w,i)=>w.classList.toggle('lp-on',i<count))}
    };
    const queueScroll=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(renderScroll)};
    on('scroll',queueScroll,{passive:true});on('resize',queueScroll);on('hashchange',queueScroll);
    cleanups.push(()=>cancelAnimationFrame(scrollFrame));
    targets.forEach(({link,id})=>{
      const select=()=>setSection(id);
      link.addEventListener('click',select);cleanups.push(()=>link.removeEventListener('click',select));
    });
    const mobile=root.querySelector<HTMLDetailsElement>('.lp-mobile-nav');
    if(mobile){
      const select=(event:MouseEvent)=>{if(event.target instanceof Element&&event.target.closest('a'))mobile.open=false};
      const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&mobile.open){mobile.open=false;mobile.querySelector('summary')?.focus()}};
      mobile.addEventListener('click',select);mobile.addEventListener('keydown',escape);
      cleanups.push(()=>{mobile.removeEventListener('click',select);mobile.removeEventListener('keydown',escape)});
    }

    // Reveal each card as it enters the viewport; count only after its own reveal begins.
    const reveals=Array.from(root.querySelectorAll<HTMLElement>('.lp-rv'));
    const counters=new Map<HTMLElement,number>();
    const finishCounter=(el:HTMLElement)=>{el.textContent=el.dataset.count??el.textContent};
    const countUp=(el:HTMLElement,delay:number)=>{
      const target=Number(el.dataset.count);
      if(!Number.isFinite(target))return;
      const start=performance.now()+delay;
      el.textContent='0';
      const tick=(now:number)=>{
        if(motion.matches){finishCounter(el);counters.delete(el);return}
        const t=Math.max(0,Math.min(1,(now-start)/900));
        el.textContent=String(Math.round(target*(1-(1-t)**3)));
        if(t<1)counters.set(el,requestAnimationFrame(tick));else counters.delete(el);
      };
      counters.set(el,requestAnimationFrame(tick));
    };
    const reveal=(el:HTMLElement,animate:boolean)=>{
      if(el.classList.contains('lp-in'))return;
      el.classList.add('lp-in');
      const delay=Number(el.dataset.revealDelay??0);
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(counter=>animate?countUp(counter,delay):finishCounter(counter));
    };
    if(!motion.matches&&'IntersectionObserver' in window){
      root.classList.add('lp-js');
      const io=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(entry.isIntersecting){reveal(entry.target as HTMLElement,true);io.unobserve(entry.target)}
      }),{rootMargin:'0px 0px -4% 0px',threshold:.12});
      reveals.forEach(el=>io.observe(el));cleanups.push(()=>io.disconnect());
    }else reveals.forEach(el=>reveal(el,false));
    cleanups.push(()=>{root.classList.remove('lp-js');counters.forEach(frame=>cancelAnimationFrame(frame))});

    const changeMotion=()=>{
      if(motion.matches){root.classList.remove('lp-js');reveals.forEach(el=>reveal(el,false));counters.forEach((frame,el)=>{cancelAnimationFrame(frame);finishCounter(el)});counters.clear()}
      queueScroll();
    };
    motion.addEventListener('change',changeMotion);cleanups.push(()=>motion.removeEventListener('change',changeMotion));
    const details=Array.from(root.querySelectorAll<HTMLDetailsElement>('#faq details'));
    details.forEach(d=>{
      const toggle=()=>{if(d.open)details.forEach(other=>{if(other!==d)other.open=false})};
      d.addEventListener('toggle',toggle);cleanups.push(()=>d.removeEventListener('toggle',toggle));
    });
    root.classList.add('lp-motion-ready');renderScroll();
    cleanups.push(()=>root.classList.remove('lp-motion-ready'));
    return()=>cleanups.forEach(fn=>fn());
  },[]);
  return null;
}
