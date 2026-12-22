import { ref, onBeforeUnmount } from 'vue';
import { useEventListener } from '@vueuse/core';

export function useChainMap(profile, sources) {
  const canvas = ref(null), drag = ref(null);
  let frame, suppressClick = false;
  function startDrag(event,item) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.value = {...item, id:event.pointerId, x:event.clientX, y:event.clientY};
  }
  function hitTest(d) {
    const hit = document.elementFromPoint(d.x,d.y);
    const lane = hit?.closest('[data-lane]')?.dataset.lane;
    const index = hit?.closest('[data-index]')?.dataset.index;
    d.indexTo = index === undefined ? null : Number(index);
    if (d.key) { d.target = lane; return; }
    d.target = hit?.closest('.stage') ? lane : null;
    if (d.target && lane !== d.lane &&
      (sources(d.lane)[d.index].kind === 'warp' || sources(lane)[d.indexTo ?? 0].kind === 'warp')) d.target = null;
  }
  function scrollEdge() {
    const d = drag.value;
    if (!d?.active) return;
    const scroller = getComputedStyle(document.body).position === 'fixed' ? document.body : document.scrollingElement;
    const delta = d.y < 90 ? -10 : d.y > innerHeight-100 ? 10 : 0;
    if (delta) { scroller.scrollTop += delta; hitTest(d); }
    frame = requestAnimationFrame(scrollEdge);
  }
  useEventListener(window,'pointermove',event=>{
    const d = drag.value;
    if (!d || d.id !== event.pointerId) return;
    if (!d.active) {
      if (Math.hypot(d.x-event.clientX,d.y-event.clientY)<6) return;
      d.active = true;
      frame = requestAnimationFrame(scrollEdge);
    }
    d.x=event.clientX; d.y=event.clientY;
    hitTest(d);
  });
  function cancel() {
    cancelAnimationFrame(frame);
    drag.value=null;
  }
  useEventListener(window,'pointerup',event=>{
    const d=drag.value;
    if (!d || d.id !== event.pointerId) return;
    cancel();
    if (!d.active) return;
    suppressClick = true;
    setTimeout(()=>suppressClick=false,0);
    if (!d.target) return;
    if (d.key) profile.value.routes[d.key] = d.target;
    else {
      const from = sources(d.lane), to = sources(d.target);
      const i = d.indexTo ?? 0;
      if (from !== to) {
        if (from[d.index].kind === 'warp' || to[i].kind === 'warp') return;
        [from[d.index],to[i]] = [to[i],from[d.index]];
      } else if (d.indexTo !== null) {
        const key = d.lane + 'Index';
        const selected = from[profile.value[key] ?? 0];
        from.splice(i,0,...from.splice(d.index,1));
        profile.value[key] = from.indexOf(selected);
      }
    }
  });
  useEventListener(canvas,'click',event=>{
    if (suppressClick) { event.preventDefault(); event.stopPropagation(); }
  },{capture:true});
  useEventListener(window,['pointercancel','blur'],cancel);
  useEventListener(window,'keydown',event=>{ if(event.key==='Escape') cancel(); });
  onBeforeUnmount(cancel);
  return {canvas,drag,startDrag};
}
