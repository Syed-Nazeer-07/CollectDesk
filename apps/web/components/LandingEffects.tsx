'use client';
import {useEffect} from 'react';

/* Scroll and motion behavior for the landing page. Renders nothing; it only wires up the markup in app/page.tsx. */
export default function LandingEffects(){
  useEffect(()=>{
    const root=document.querySelector<HTMLElement>('.lp');
    if(!root) return;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasIO='IntersectionObserver' in window;
    const cleanups:Array<()=>void>=[];
    const on=<K extends keyof WindowEventMap>(type:K,fn:()=>void,opts?:AddEventListenerOptions)=>{
      window.addEventListener(type,fn,opts);cleanups.push(()=>window.removeEventListener(type,fn));
    };
    if(!reduce) root.classList.add('lp-js');
    cleanups.push(()=>root.classList.remove('lp-js'));

    // Floating nav gets a stronger background once the page scrolls.
    const nav=root.querySelector<HTMLElement>('.lp-nav');
    const onScrollNav=()=>nav?.classList.toggle('lp-scrolled',window.scrollY>24);
    onScrollNav();on('scroll',onScrollNav,{passive:true});
    const mobileMenu=root.querySelector<HTMLDetailsElement>('.lp-mobile-nav');
    if(mobileMenu){
      const closeOnSelect=(event:MouseEvent)=>{
        if(event.target instanceof Element && event.target.closest('a')) mobileMenu.open=false;
      };
      const closeOnEscape=(event:KeyboardEvent)=>{
        if(event.key==='Escape' && mobileMenu.open){
          mobileMenu.open=false;
          mobileMenu.querySelector('summary')?.focus();
        }
      };
      mobileMenu.addEventListener('click',closeOnSelect);
      mobileMenu.addEventListener('keydown',closeOnEscape);
      cleanups.push(()=>{
        mobileMenu.removeEventListener('click',closeOnSelect);
        mobileMenu.removeEventListener('keydown',closeOnEscape);
      });
    }


    // Keep primary navigation synchronized with the section in view.
    // The active state is a location indicator, not a separate route.
    const navLinks=Array.from(root.querySelectorAll<HTMLAnchorElement>('.lp-nav-link[href^="#"]'));
    const navTargets=navLinks.map(link=>({
      link,id:(link.getAttribute('href')||'').slice(1)
    })).filter(item=>item.id.length>0);
    let activeSection:string|null=null;
    const setActiveSection=(id:string)=>{
      if(id===activeSection)return;
      activeSection=id;
      navTargets.forEach(({link,id:target})=>{
        const active=target===id;
        link.classList.toggle('lp-active',active);
        if(active)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    };
    const syncActiveSection=()=>{
      const scanLine=Math.min(270,window.innerHeight*.35);
      let id='';
      navTargets.forEach(({id:target})=>{
        const section=document.getElementById(target);
        if(section&&section.getBoundingClientRect().top<=scanLine)id=target;
      });
      setActiveSection(id);
    };
    let navFrame=0;
    const queueActiveSection=()=>{
      if(navFrame)return;
      navFrame=requestAnimationFrame(()=>{
        navFrame=0;
        syncActiveSection();
      });
    };
    navTargets.forEach(({link,id})=>{
      const handleClick=()=>setActiveSection(id);
      link.addEventListener('click',handleClick);
      cleanups.push(()=>link.removeEventListener('click',handleClick));
    });
    syncActiveSection();
    on('scroll',queueActiveSection,{passive:true});
    on('resize',queueActiveSection);
    on('hashchange',queueActiveSection);
    cleanups.push(()=>cancelAnimationFrame(navFrame));

    // Reveal on scroll.
    const reveals=root.querySelectorAll<HTMLElement>('.lp-rv');
    if(hasIO&&!reduce){
      const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('lp-in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px',threshold:.08});
      reveals.forEach(el=>io.observe(el));cleanups.push(()=>io.disconnect());
    } else reveals.forEach(el=>el.classList.add('lp-in'));

    // A feature link opens its corresponding native lifecycle disclosure.
    // Direct hash links also work; controls remain usable without JavaScript.
    const openStage=()=>{
      const hash=window.location.hash;
      if(!/^#stage-[0-6]$/.test(hash))return;
      const stage=root.querySelector<HTMLDetailsElement>(hash);
      if(stage)stage.open=true;
    };
    const stageLinks=root.querySelectorAll<HTMLAnchorElement>('a[href^="#stage-"]');
    stageLinks.forEach(link=>{
      const handleClick=()=>{
        const id=link.getAttribute('href');
        if(id&&/^#stage-[0-6]$/.test(id)){
          const stage=root.querySelector<HTMLDetailsElement>(id);
          if(stage)stage.open=true;
        }
      };
      link.addEventListener('click',handleClick);
      cleanups.push(()=>link.removeEventListener('click',handleClick));
    });
    on('hashchange',openStage);openStage();

    // FAQ: keep one answer open at a time.
    const details=Array.from(root.querySelectorAll<HTMLDetailsElement>('#faq details'));
    details.forEach(d=>{
      const onToggle=()=>{if(d.open) details.forEach(o=>{if(o!==d) o.open=false})};
      d.addEventListener('toggle',onToggle);cleanups.push(()=>d.removeEventListener('toggle',onToggle));
    });

    return()=>cleanups.forEach(fn=>fn());
  },[]);
  return null;
}
