// Keyframes for the procedural creatures. Injected once; html.cv-reduce / prefers-reduced-motion disable them globally.
const CSS = `
.cvc-breathe{animation:cvc-breathe 3.4s ease-in-out infinite}
@keyframes cvc-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.028,.972)}}
.cvc-breathe-slow{animation:cvc-breathe 5.2s ease-in-out infinite}
.cvc-bounce{animation:cvc-bounce .9s cubic-bezier(.3,0,.4,1) infinite}
@keyframes cvc-bounce{0%,100%{transform:translateY(0) scale(1.03,.97)}45%{transform:translateY(-11px) scale(.97,1.04)}70%{transform:translateY(-4px)}}
.cvc-float{animation:cvc-float 3.6s ease-in-out infinite}
@keyframes cvc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.cvc-sway{animation:cvc-sway 3.2s ease-in-out infinite}
@keyframes cvc-sway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
.cvc-ear{animation:cvc-ear 4.6s ease-in-out infinite}
@keyframes cvc-ear{0%,70%,100%{transform:rotate(0)}76%{transform:rotate(-9deg)}82%{transform:rotate(3deg)}88%{transform:rotate(0)}}
.cvc-tail{animation:cvc-tail 2.8s ease-in-out infinite}
@keyframes cvc-tail{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(8deg)}}
.cvc-flap{animation:cvc-flap 2.4s ease-in-out infinite}
@keyframes cvc-flap{0%,100%{transform:rotate(4deg)}50%{transform:rotate(-10deg)}}
.cvc-flapL{animation:cvc-flapL 2.4s ease-in-out infinite}
@keyframes cvc-flapL{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(10deg)}}
.cvc-flicker{animation:cvc-flicker .9s ease-in-out infinite}
@keyframes cvc-flicker{0%,100%{transform:scale(1,1) skewX(0)}33%{transform:scale(.93,1.08) skewX(4deg)}66%{transform:scale(1.04,.95) skewX(-3deg)}}
.cvc-blink{animation:cvc-blink 5.4s infinite;transform-box:fill-box;transform-origin:center}
@keyframes cvc-blink{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.08)}}
.cvc-twinkle{animation:cvc-twinkle 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes cvc-twinkle{0%,100%{opacity:.25;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
.cvc-rise{animation:cvc-rise 3.4s ease-in infinite}
@keyframes cvc-rise{0%{transform:translateY(6px);opacity:0}20%{opacity:.95}100%{transform:translateY(-46px);opacity:0}}
.cvc-drift{animation:cvc-drift 4s ease-in-out infinite}
@keyframes cvc-drift{0%{transform:translate(0,4px) rotate(0);opacity:0}20%{opacity:.9}100%{transform:translate(14px,-40px) rotate(160deg);opacity:0}}
.cvc-pulse{animation:cvc-pulse 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes cvc-pulse{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:.95;transform:scale(1.05)}}
.cvc-spin{animation:cvc-spin 18s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes cvc-spin{to{transform:rotate(360deg)}}
.cvc-zzz{animation:cvc-zzz 3s ease-out infinite}
@keyframes cvc-zzz{0%{transform:translate(0,0) scale(.5);opacity:0}20%{opacity:1}100%{transform:translate(16px,-34px) scale(1.15);opacity:0}}
.cvc-heart{animation:cvc-heart 2.6s ease-out infinite}
@keyframes cvc-heart{0%{transform:translate(0,4px) scale(.4);opacity:0}25%{opacity:1;transform:translate(-3px,-8px) scale(1)}100%{transform:translate(5px,-42px) scale(.9);opacity:0}}
.cvc-tear{animation:cvc-tear 2.2s ease-in infinite}
@keyframes cvc-tear{0%{transform:translateY(0) scale(.6);opacity:0}15%{opacity:1;transform:translateY(0) scale(1)}100%{transform:translateY(26px);opacity:0}}
.cvc-hop{animation:cvc-hop 1.8s ease-in-out infinite}
@keyframes cvc-hop{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-6px) rotate(6deg)}}
.cvc-bob{animation:cvc-bob 3s ease-in-out infinite;transform-origin:50% 100%}
@keyframes cvc-bob{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-4px) scale(.985,1.02)}}
.cvc-shake{animation:cvc-shake 1.6s ease-in-out infinite}
@keyframes cvc-shake{0%,80%,100%{transform:translateX(0)}84%{transform:translateX(-2px)}88%{transform:translateX(2px)}92%{transform:translateX(-1px)}}
`;
let done = false;
export function ensureCreatureStyles() {
  if (done || typeof document === 'undefined') return;
  done = true;
  const el = document.createElement('style');
  el.id = 'cv-creature-anim';
  el.textContent = CSS;
  document.head.appendChild(el);
}
