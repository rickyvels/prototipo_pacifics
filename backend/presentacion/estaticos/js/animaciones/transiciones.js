const v3MotionRunning = new Set();
function v3MotionAnimate(element, frames, options = {}) {
  if (!element || typeof element.animate !== 'function') return null;
  const animation = element.animate(frames, { duration:480, easing:'cubic-bezier(.2,.7,.25,1)', fill:'backwards', ...options });
  v3MotionRunning.add(animation);
  const release = () => v3MotionRunning.delete(animation);
  animation.addEventListener('finish', release, {once:true});
  animation.addEventListener('cancel', release, {once:true});
  return animation;
}
function v3MotionCancel() {
  for (const animation of v3MotionRunning) animation.cancel();
  v3MotionRunning.clear();
}
function v3MotionAfterPage(id, previousPage) {
  if (id === previousPage) return;
  v3MotionCancel();
  const content = $('content');
  v3MotionAnimate(content,[{opacity:.2,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}]);
  if (id !== 'cloud') return;
  const groups = ['.cloud-kpis > .cloud-kpi','.cloud-main-grid > .cloud-card','.cloud-bottom-grid > .cloud-card'];
  groups.forEach((selector,group) => {
    content.querySelectorAll(selector).forEach((card,index) => {
      v3MotionAnimate(card,[{opacity:.1,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,delay:Math.min(400,group*100+index*85)});
    });
  });
}
function v3MotionComparison(container) {
  v3MotionAnimate(container?.querySelector('.cloud-comparison-plot'),[{opacity:.25,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:450});
}
