const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const groups=[...document.querySelectorAll('.more-group')].map(group=>{
 const button=group.querySelector('button'),panel=group.querySelector('.more-panel');
 const links=[...panel.querySelectorAll('li')];
 const timeline=window.gsap?.timeline({paused:true}).to(panel,{gridTemplateRows:'1fr',duration:.34,ease:'power3.out',easeReverse:'power2.inOut'},0)
  .fromTo(links,{y:-9,opacity:0},{y:0,opacity:1,duration:.25,stagger:.045,ease:'power2.out',easeReverse:true},.06);
 return {button,panel,timeline};
});
function setGroup({button,panel,timeline},open,instant){
 button.setAttribute('aria-expanded',String(open));
 panel.inert=!open;
 if(!timeline||instant||reduced.matches){
  if(timeline)timeline.progress(open?1:0).pause();
  else panel.style.gridTemplateRows=open?'1fr':'0fr';
 }else if(open)timeline.play();
 else timeline.reverse();
}
for(const [index,group] of groups.entries()){
 group.button.disabled=false;
 setGroup(group,index===0,true);
 group.button.addEventListener('click',()=>{
  const open=group.button.getAttribute('aria-expanded')==='false';
  for(const other of groups)if(other!==group&&other.button.getAttribute('aria-expanded')==='true')setGroup(other,false,false);
  setGroup(group,open,false);
 });
}
reduced.addEventListener('change',()=>{if(reduced.matches)for(const group of groups)setGroup(group,group.button.getAttribute('aria-expanded')==='true',true)});
