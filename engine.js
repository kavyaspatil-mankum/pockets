/* Pockets engine 1.1 (art layer)
   Plays a Pocket recipe inside any sized element:
     const p = Pockets.play(element, recipe, {start}); ... p.destroy();
   Recipe: {to, title, intro, wrap, world, steps:[{type, ...}], note:{title, body, sign}, photo,
            art:{bg, reveal} (relative image paths), look:{catch, nouns:[one,many], vessel}}
   No network and no storage. Everything a sender typed is set as text, never as markup. */
(function(){
'use strict';
let uid=0;
const RM=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
const NOTES=[523.25,587.33,659.25,783.99,880];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clampInt=(v,a,b,d)=>{ const n=Math.round(Number(v)); return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d; };
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{ const A=hex(a),B=hex(b); return '#'+A.map((x,i)=>Math.round(x+(B[i]-x)*t).toString(16).padStart(2,'0')).join(''); };
const norm=s=>String(s).normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'');
function colorsAt(stops,v){
  let i=0; while(i<stops.length-2&&v>stops[i+1].at) i++;
  const a=stops[i], b=stops[i+1], t=Math.max(0,Math.min(1,(v-a.at)/(b.at-a.at))), o={};
  for(const k in a.c) o[k]=mix(a.c[k],b.c[k],t);
  return o;
}

/* ---------- styles ---------- */
const CSS=`
.pk-root{position:relative;overflow:hidden;container-type:size;background:#03161d;color:#fff8f0;font:16px/1.5 Figtree,system-ui,sans-serif;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.pk-root *{box-sizing:border-box;min-width:0}
.pk-root [hidden]{display:none!important}
.pk-root button{font:600 16px/1 Figtree,system-ui,sans-serif;min-height:44px;padding:0 22px;border:0;border-radius:999px;background:#ffc15e;color:#0b2a31;cursor:pointer}
.pk-root button:focus-visible{outline:3px solid #f4f59a;outline-offset:3px}
.pk-world{position:absolute;inset:0;background:linear-gradient(var(--st),var(--sm) 52%,var(--sl) 74%)}
.pk-world>svg{position:absolute;inset:0;width:100%;height:100%}
.pk-rv{opacity:0;transition:opacity 2.5s}
.pk-reveal .pk-rv{opacity:1}
@keyframes pk-fly{from{transform:translateX(-160px)}to{transform:translateX(1360px)}}
@keyframes pk-rise{0%{transform:translateY(0);opacity:0}25%{opacity:.9}100%{transform:translateY(-300px);opacity:0}}
@keyframes pk-fall{from{transform:translate(0,-120px)}to{transform:translate(-30px,140px)}}
@keyframes pk-burst{0%{transform:scale(.1);opacity:0}15%{opacity:1}70%{opacity:.85}100%{transform:scale(1);opacity:0}}
@keyframes pk-shoot{0%{transform:translate(0,0);opacity:0}6%{opacity:1}26%,100%{transform:translate(-460px,240px);opacity:0}}
@keyframes pk-float{0%{transform:translateY(40px);opacity:0}12%{opacity:1}100%{transform:translateY(-580px);opacity:0}}
@keyframes pk-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.pk-fly{animation:pk-fly 16s linear infinite}
.pk-mote{animation:pk-rise 8s ease-in infinite}
.pk-drop{animation:pk-fall .9s linear infinite}
.pk-burst{transform-box:fill-box;transform-origin:center;animation:pk-burst 2.8s ease-out infinite}
.pk-shoot{animation:pk-shoot 5.5s ease-in infinite}
.pk-kandil{animation:pk-float 15s linear infinite}
.pk-wrap{position:absolute;inset:0;z-index:5;overflow:hidden;display:grid;place-content:center;justify-items:center;gap:2.2cqh;padding:24px 16px;text-align:center;background:repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 8px),repeating-linear-gradient(-45deg,rgba(0,0,0,.08) 0 2px,transparent 2px 8px),var(--wbg,#0d3f49);transition:opacity 1.1s ease .35s}
.pk-art{position:absolute;inset:0;overflow:hidden;background:#05080c}
.pk-art>div{position:absolute;inset:0;background-position:center;background-repeat:no-repeat}
.pk-afill{background-size:cover;filter:blur(28px) brightness(.5) saturate(1.2);transform:scale(1.15)}
.pk-aimg,.pk-arev{background-size:cover;transform:scale(calc(1.07 - var(--p) * .07));filter:brightness(calc(.62 + var(--p) * .38)) saturate(calc(.75 + var(--p) * .35))}
.pk-arev{opacity:0;transition:opacity 2.6s ease;filter:none;transform:scale(1.02)}
.pk-reveal .pk-arev{opacity:1;transform:scale(1);transition:opacity 2.6s ease,transform 9s ease-out}
.pk-adim{background:linear-gradient(rgba(2,6,10,.55),rgba(2,6,10,.05) 30%,rgba(2,6,10,.1) 62%,rgba(2,6,10,.7));opacity:calc(1 - var(--p) * .55);transition:opacity 1s}
.pk-reveal .pk-adim{opacity:.35}
.pk-art>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
@container (min-aspect-ratio:7/10){.pk-aimg,.pk-arev{background-size:contain}}
.pk-root .pk-wrap.pk-wart{background:#05080c;isolation:isolate}
.pk-wbgimg{position:absolute;inset:-40px;z-index:-1;background-size:cover;background-position:center;filter:blur(16px) brightness(.42) saturate(1.25)}
.pk-wart h1,.pk-wart .pk-hint{text-shadow:0 2px 14px rgba(0,0,0,.6)}
.pk-wrap h1{margin:0;max-width:15em;font:700 clamp(26px,7.5cqw,46px)/1.08 Kalam,cursive;text-wrap:balance}
.pk-wsvg{width:min(72cqw,320px,46cqh);height:auto;overflow:visible;cursor:pointer;transition:transform 1.2s cubic-bezier(.7,0,.3,1) .35s}
.pk-hint{margin:0;font-size:14px;opacity:.8}
.pk-part{transform-box:fill-box;transition:transform .6s ease,opacity .5s}
.pk-flap{transform-origin:50% 0}
.pk-seal,.pk-bow{transform-origin:50% 50%}
.pk-lid{transform-origin:50% 100%}
.pk-opening .pk-wrap{opacity:0;pointer-events:none}
.pk-opening .pk-wsvg{transform:scale(4.5)}
.pk-opening .pk-flap{transform:scaleY(-1)}
.pk-opening .pk-seal,.pk-opening .pk-bow{transform:scale(1.5);opacity:0}
.pk-opening .pk-lid{transform:translate(0,-80px) rotate(-12deg)}
.pk-opening .pk-card{transform:translateY(-46px)}
.pk-opening .pk-rays{opacity:1!important}
.pk-play{position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:auto minmax(0,1fr) auto;transition:opacity 2.4s}
.pk-fade{opacity:0;pointer-events:none}
.pk-bar{display:flex;align-items:center;gap:12px;padding:10px max(14px,4cqw)}
.pk-name{flex:1;margin:0;font:700 clamp(17px,4.8cqw,22px)/1.15 Kalam,cursive;text-shadow:0 1px 8px rgba(0,0,0,.35);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pk-seam{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.pk-seam li{width:clamp(12px,5cqw,24px);height:4px;border-radius:2px;background:rgba(255,248,240,.28);transition:background .8s}
.pk-seam li.on{background:#ffc15e}
.pk-root .pk-snd{width:44px;padding:0;display:grid;place-items:center;background:rgba(2,20,26,.45);color:#fff8f0}
.pk-snd[aria-pressed="true"] .pk-mute,.pk-snd[aria-pressed="false"] .pk-wave{display:none}
.pk-stage{position:relative}
.pk-step{position:absolute;inset:0}
.pk-center{display:grid;place-items:center;padding:8px}
.pk-low{display:grid;align-content:end;justify-items:center;gap:14px;padding-bottom:5%}
.pk-guide{display:grid;justify-items:center;padding:6px 14px max(16px,2.4cqh)}
.pk-guide p{margin:0;max-width:34ch;min-height:44px;padding:10px 18px;border-radius:16px;background:rgba(2,20,26,.6);text-align:center;font-size:clamp(15px,4.2cqw,17px);line-height:1.4}
.pk-guide p:empty{visibility:hidden}
.pk-ffs{position:absolute;inset:0 0 34% 0}
.pk-root .pk-ff{position:absolute;left:0;top:0;width:48px;height:48px;min-height:0;padding:0;border-radius:50%;background:transparent}
.pk-ff::before{content:"";position:absolute;inset:17px;border-radius:50%;background:var(--c);box-shadow:0 0 10px 5px color-mix(in srgb,var(--c) 55%,transparent),0 0 28px 12px color-mix(in srgb,var(--c) 22%,transparent)}
.pk-vessel{position:absolute;left:50%;bottom:6%;width:clamp(64px,22cqw,112px);aspect-ratio:3/4;transform:translateX(-50%);--lit:0}
.pk-vglow{position:absolute;inset:-70%;border-radius:50%;background:radial-gradient(color-mix(in srgb,var(--c) 75%,transparent),transparent 62%);opacity:calc(.08 + var(--lit) * .92);transform:scale(calc(.55 + var(--lit) * .65));transition:opacity .7s,transform .7s}
.pk-vessel svg{position:relative;width:100%;height:100%;overflow:visible}
.pk-lit{opacity:var(--lit);transition:opacity .7s}
.pk-gate{width:min(86cqw,58cqh,420px);height:auto;transition:transform 1.4s ease,opacity 1.4s}
.pk-gate.open{transform:scale(1.3);opacity:0}
.pk-rim{fill:rgba(3,22,29,.55);stroke:rgba(255,248,240,.18);stroke-width:3}
.pk-band{fill:none;stroke-width:40;pointer-events:stroke;cursor:pointer;transition:stroke .3s}
.pk-b0{stroke:#2c5866}.pk-b1{stroke:#3a6a77}.pk-b2{stroke:#4a7d89}
.pk-ring{outline:none}.pk-ring:focus-visible .pk-band{stroke:#6aa3b0}
.pk-stitch{fill:none;stroke:#ffc15e;stroke-width:2.5;stroke-dasharray:7 7;opacity:.75;pointer-events:none}
.pk-petal{fill:#ff9fb0;pointer-events:none}
.pk-axis{stroke:#ff9fb0;stroke-width:2;stroke-dasharray:2 8;opacity:.5;pointer-events:none}
.pk-stones{position:relative;display:flex;align-items:center;gap:clamp(8px,3cqw,26px)}
.pk-stones::before{content:"";position:absolute;left:6%;right:6%;top:50%;height:6px;margin-top:-3px;border-radius:3px;background:linear-gradient(90deg,transparent,#f4f59a,#ffc15e,#f4f59a,transparent);opacity:0;transition:opacity 1.2s}
.pk-stones.done::before{opacity:1}
.pk-root .pk-stone{position:relative;width:clamp(46px,14cqw,84px);height:clamp(36px,10cqw,60px);min-height:0;padding:0;border-radius:50%;background:radial-gradient(circle at 40% 35%,#6f8f9a,#36545e 70%);box-shadow:0 6px 0 #1d3138,0 10px 18px rgba(0,0,0,.35);transition:background .25s,box-shadow .25s}
.pk-root .pk-stone:nth-child(even){top:10px}
.pk-root .pk-stone.lit{background:radial-gradient(circle at 40% 35%,#fff6c8,#ffc15e 70%);box-shadow:0 6px 0 #9a6a16,0 0 28px 8px rgba(255,193,94,.6)}
.pk-root .pk-stones.miss .pk-stone{background:radial-gradient(circle at 40% 35%,#ffc2cc,#c0405a 70%)}
.pk-root .pk-stone:disabled{cursor:default}
.pk-root .pk-ghost{background:rgba(2,20,26,.6);color:#fff8f0}
.pk-root .pk-ghost:disabled{opacity:.45;cursor:default}
.pk-card2{width:min(94%,440px);padding:20px;border-radius:18px;background:rgba(2,20,26,.66);display:grid;gap:12px;text-align:center}
.pk-q{margin:0;font:700 clamp(21px,6cqw,30px)/1.15 Kalam,cursive;text-wrap:balance}
.pk-in{width:100%;min-height:48px;padding:10px 14px;border-radius:12px;border:2px solid rgba(255,248,240,.35);background:rgba(255,248,240,.1);color:#fff8f0;font:600 18px/1.2 Figtree,system-ui,sans-serif;text-align:center;-webkit-user-select:text;user-select:text}
.pk-in::placeholder{color:rgba(255,248,240,.55)}
.pk-in:focus{outline:none;border-color:#ffc15e}
.pk-in.bad{animation:pk-shake .35s;border-color:#ff8fa3}
.pk-in.ok{border-color:#9be3b5}
.pk-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.pk-hintline{margin:0;font-size:15px;opacity:.9}
.pk-scrbox{display:grid;justify-items:center;gap:14px;width:100%}
.pk-scr{position:relative;width:min(88cqw,440px);aspect-ratio:2/1.15;border-radius:18px;overflow:hidden;background:#fff7ec;color:#123a44;display:grid;place-items:center;padding:18px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
.pk-scr p{margin:0;font:700 clamp(21px,6.5cqw,32px)/1.15 Kalam,cursive;text-align:center;text-wrap:balance}
.pk-scr canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;transition:opacity .9s}
.pk-scr canvas.gone{opacity:0;pointer-events:none}
.pk-holdbox{display:grid;justify-items:center;gap:12px}
.pk-root .pk-bud{width:min(46cqw,30cqh,200px);height:auto;aspect-ratio:1;padding:0;border-radius:50%;background:rgba(2,20,26,.45);touch-action:none;-webkit-touch-callout:none}
.pk-bud svg{width:100%;height:100%;overflow:visible}
.pk-rbg{fill:none;stroke:rgba(255,248,240,.2);stroke-width:6}
.pk-rfg{fill:none;stroke:#ffc15e;stroke-width:6;stroke-linecap:round;stroke-dasharray:100;transform:rotate(-90deg);transform-origin:60px 60px}
.pk-holdl{margin:0;font:700 clamp(20px,5.5cqw,26px)/1.2 Kalam,cursive;text-align:center;text-shadow:0 1px 8px rgba(0,0,0,.4)}
.pk-dots{width:min(88cqw,58cqh,440px);height:auto;overflow:visible}
.pk-dot{cursor:pointer;outline:none}
.pk-dot .h{fill:transparent}
.pk-dot .v{fill:#fff8f0;transition:fill .3s}
.pk-dot text{fill:#fff8f0;font:600 5px Figtree,system-ui,sans-serif;pointer-events:none;paint-order:stroke;stroke:rgba(2,20,26,.7);stroke-width:1px}
.pk-dot.done .v{fill:#ffc15e}
.pk-dot.bad .v{fill:#ff8fa3}
.pk-dot:focus-visible .v{stroke:#f4f59a;stroke-width:1}
.pk-trail{fill:none;stroke:#ffc15e;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.pk-shapefill{fill:#ff9fb0;opacity:0;transition:opacity 1.2s;pointer-events:none}
.pk-shapefill.on{opacity:.55}
.pk-note{position:absolute;left:0;right:0;bottom:0;z-index:4;display:grid;justify-items:center;padding:0 14px max(16px,2.4cqh);transform:translateY(115%);transition:transform 1.4s cubic-bezier(.2,.8,.2,1)}
.pk-note.up{transform:none}
.pk-paper{width:min(100%,520px);max-height:88cqh;overflow:auto;padding:22px 24px 18px;border-radius:14px;background:#fff7ec;color:#123a44;box-shadow:0 20px 50px rgba(0,0,0,.3);outline:2px dashed #d0345a;outline-offset:-10px;-webkit-user-select:text;user-select:text}
.pk-photo{display:block;width:100%;max-height:34cqh;object-fit:cover;border-radius:10px;margin:0 0 14px}
.pk-paper h2{margin:0 0 8px;font:700 clamp(26px,7cqw,40px)/1.05 Kalam,cursive;color:#a8203f;text-wrap:balance}
.pk-paper p{margin:0 0 10px;font:400 clamp(17px,4.6cqw,19px)/1.45 Kalam,cursive}
.pk-paper .pk-sig{text-align:right}
.pk-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.pk-root .pk-out{background:transparent;color:#123a44;box-shadow:inset 0 0 0 2px #123a44}
.pk-root .pk-back{position:absolute;left:50%;bottom:max(16px,2.4cqh);z-index:4;transform:translateX(-50%)}
@media (prefers-reduced-motion:reduce){.pk-root *,.pk-root *::before{animation:none!important;transition:none!important}}
`;
function injectCSS(){
  if(document.getElementById('pk-css')) return;
  const s=document.createElement('style'); s.id='pk-css'; s.textContent=CSS; document.head.appendChild(s);
}

/* ---------- scenery helpers ---------- */
const starsSvg=(r,n,maxY,grow)=>{
  let s='';
  for(let i=0;i<n;i++){
    const o=(r()*.6+.3).toFixed(2), t=(r()*.8).toFixed(2);
    s+=`<circle cx="${(r()*1200)|0}" cy="${(r()*maxY)|0}" r="${(r()*1.5+.5).toFixed(1)}" fill="#fff" style="opacity:${grow?`calc(clamp(0,(var(--p) - ${t}) * 4,1) * ${o})`:o}"/>`;
  }
  return s;
};
const groundSvg=(r,base=706)=>{
  const e=x=>base+13*Math.sin(x/170)+7*Math.sin(x/61+1);
  let d='M0 800'; for(let x=0;x<=1200;x+=20) d+=`L${x} ${e(x).toFixed(1)}`;
  let t=''; for(let i=0;i<46;i++){ const x=(i*26+r()*16)|0, y=(e(x)+5)|0; t+=`<path d="M${x} ${y}q-3-14-10-22M${x} ${y}q1-17 2-28M${x} ${y}q5-12 11-18"/>`; }
  return `<path style="fill:var(--near)" d="${d}L1200 800z"/><g style="stroke:var(--near)" fill="none" stroke-width="3" stroke-linecap="round">${t}</g>`;
};
const birdsSvg=c=>{
  const b=(x,y)=>`<path d="M${x} ${y}q8-8 16 0q8-8 16 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  return `<g class="pk-fly">${b(0,196)}${b(40,212)}</g><g class="pk-fly" style="animation-delay:-6s">${b(0,238)}</g><g class="pk-fly" style="animation-delay:-11s">${b(0,168)}${b(36,180)}${b(70,174)}</g>`;
};
const motesSvg=(r,cols,n=12)=>{
  let s=''; for(let i=0;i<n;i++) s+=`<circle class="pk-mote" cx="${(250+r()*700)|0}" cy="${(640+r()*80)|0}" r="${(1.5+r()*2).toFixed(1)}" fill="${cols[i%cols.length]}" style="animation-delay:${(-r()*8).toFixed(1)}s"/>`;
  return s;
};

/* ---------- worlds: each changes from closed (p=0) to open (p=1) ---------- */
const WORLDS={
 dawn:{ name:'Dawn valley', blurb:'Night turns to sunrise over a lake.', catch:'#f4f59a', vessel:'lantern', nouns:['firefly','fireflies'],
  stops:[
   {at:0,c:{st:'#03161d',sm:'#072a33',sl:'#0f4250',far:'#0c3843',mid:'#072a32',near:'#031820',water:'#062a33'}},
   {at:.34,c:{st:'#05202c',sm:'#123f52',sl:'#2e6377',far:'#1b4b5c',mid:'#10394a',near:'#08252e',water:'#1a4a5c'}},
   {at:.67,c:{st:'#12324a',sm:'#4c6a86',sl:'#ef8f86',far:'#576f8a',mid:'#2f4b5e',near:'#173141',water:'#b4808a'}},
   {at:1,c:{st:'#5b98bd',sm:'#f2b0a2',sl:'#ffc15e',far:'#a9b7cc',mid:'#6f8ba1',near:'#34505f',water:'#f6b77a'}}],
  svg(r,u){
   let shine=''; for(let i=0;i<14;i++) shine+=`<path d="M${(r()*1100)|0} ${(596+r()*110)|0}h${(30+r()*90)|0}"/>`;
   return `<defs><radialGradient id="${u}h"><stop offset="0" stop-color="#fff2c4" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc15e" stop-opacity=".45"/><stop offset="1" stop-color="#ffc15e" stop-opacity="0"/></radialGradient></defs>
<g style="opacity:calc(1 - var(--p))">${starsSvg(r,90,430)}</g>
<g style="transform:translateY(calc((1 - var(--p)) * 330px))"><circle cx="600" cy="250" r="300" fill="url(#${u}h)" style="opacity:var(--p)"/><circle cx="600" cy="250" r="56" fill="#fff0c9"/></g>
<path style="fill:var(--far)" d="M0 560V420l110-50 90 40 120-90 100 60 80-40 60 70 40 22 40-22 70-80 100 60 90-40 120 70 70-30 110 50V560z"/>
<path style="fill:var(--mid)" d="M0 600V500Q150 455 300 500T600 492Q760 450 900 500T1200 478V600z"/>
<rect style="fill:var(--water)" y="580" width="1200" height="150"/>
<g stroke="#fff" stroke-opacity=".16" stroke-width="2" stroke-linecap="round">${shine}</g>
<ellipse cx="600" cy="616" rx="24" ry="46" fill="#ffe3b0" style="opacity:clamp(0,(var(--p) - .55) * 2.2,1)"/>
${groundSvg(r)}
<g class="pk-rv">${birdsSvg('#2b4552')}</g><g class="pk-rv">${motesSvg(r,['#fff3c4'])}</g>`;
  }},
 monsoon:{ name:'Monsoon garden', blurb:'Rain clears, flowers open, a rainbow comes out.', catch:'#d6f1ff', vessel:'pot', nouns:['raindrop','raindrops'],
  stops:[
   {at:0,c:{st:'#3b4a57',sm:'#5b6b78',sl:'#7d8b94',far:'#4d5f5c',mid:'#3d5a4a',near:'#2a4434',water:'#56656e',cloud:'#8e9aa4'}},
   {at:.5,c:{st:'#4f6f86',sm:'#8aa3b3',sl:'#c9cfc4',far:'#5f7f6a',mid:'#4f7b55',near:'#355e3b',water:'#8fa6b2',cloud:'#c4ccd3'}},
   {at:1,c:{st:'#3f9bd6',sm:'#9fd3ee',sl:'#ffe2a8',far:'#7fb38a',mid:'#5aa35f',near:'#3f8545',water:'#9bd4f0',cloud:'#ffffff'}}],
  svg(r,u){
   const bands=['#e8505b','#f39c4a','#f7d154','#7cc576','#4fa3d9','#6d6fd1','#a067c6'];
   const bow=bands.map((c,i)=>`<path d="M${240+i*12} 640A${360-i*12} ${360-i*12} 0 0 1 ${960-i*12} 640" stroke="${c}"/>`).join('');
   const cloud=(x,y,s,dir)=>`<g style="transform:translateX(calc(var(--p) * ${dir*460}px));opacity:calc(1 - var(--p) * .9)"><g transform="translate(${x} ${y}) scale(${s})" style="fill:var(--cloud)"><ellipse rx="120" ry="46"/><ellipse cx="-70" cy="14" rx="80" ry="36"/><ellipse cx="80" cy="12" rx="90" ry="38"/><ellipse cx="10" cy="-30" rx="70" ry="44"/></g></g>`;
   let rain=''; for(let i=0;i<80;i++){ const x=(r()*1300)|0, y=(r()*680)|0, l=(18+r()*22)|0; rain+=`<path class="pk-drop" d="M${x} ${y}l-6 ${l}" style="animation-delay:${(-r()).toFixed(2)}s;animation-duration:${(.6+r()*.5).toFixed(2)}s"/>`; }
   const cols=['#ff7a59','#ffb020','#ff6f91','#fff4e0','#e84a8a']; let fl='';
   for(let i=0;i<20;i++){
    const x=(250+r()*700)|0, y=(700+r()*70)|0, h=(18+r()*28)|0, t=(.08+r()*.78).toFixed(2), s=(.8+r()*.6).toFixed(2);
    fl+=`<path d="M${x} ${y}v-${h}" stroke="#2f6b35" stroke-width="3" stroke-linecap="round"/><g style="transform-box:fill-box;transform-origin:center;transform:scale(clamp(0,(var(--p) - ${t}) * 5,1))"><g transform="translate(${x} ${y-h}) scale(${s})" fill="${cols[i%5]}"><circle r="6" cy="-8"/><circle r="6" cx="7.6" cy="-2.5"/><circle r="6" cx="4.7" cy="6.5"/><circle r="6" cx="-4.7" cy="6.5"/><circle r="6" cx="-7.6" cy="-2.5"/><circle r="4" fill="#ffe07a"/></g></g>`;
   }
   return `<defs><radialGradient id="${u}s"><stop offset="0" stop-color="#fff6d6"/><stop offset=".35" stop-color="#ffe29a" stop-opacity=".6"/><stop offset="1" stop-color="#ffe29a" stop-opacity="0"/></radialGradient></defs>
<g style="opacity:var(--p)"><circle cx="910" cy="200" r="170" fill="url(#${u}s)"/><circle cx="910" cy="200" r="46" fill="#fff3c8"/></g>
<g fill="none" stroke-width="11" style="opacity:calc(clamp(0,(var(--p) - .55) * 2.6,1) * .8)">${bow}</g>
${cloud(380,150,1.3,-1)}${cloud(820,110,1.1,1)}${cloud(620,240,1.5,1)}${cloud(160,280,1,-1)}
<path style="fill:var(--far)" d="M0 560Q200 470 420 540T840 520Q1000 480 1200 540V620H0z"/>
<path style="fill:var(--mid)" d="M0 630Q260 570 520 620T1040 610Q1120 600 1200 620V680H0z"/>
<path style="fill:var(--near)" d="M0 800V668Q300 646 600 674T1200 660V800z"/>
<ellipse cx="430" cy="728" rx="76" ry="10" style="fill:var(--water)"/><ellipse cx="790" cy="752" rx="96" ry="12" style="fill:var(--water)"/>
${fl}
<g stroke="#e6eef4" stroke-width="2" stroke-linecap="round" style="opacity:calc((1 - var(--p)) * .75)">${rain}</g>
<g class="pk-rv">${motesSvg(r,['#ff6f91','#ffb020','#7cc576','#4fa3d9'],16)}</g>`;
  }},
 lamps:{ name:'Night of lamps', blurb:'Lamps light one by one; lanterns rise at the end.', catch:'#ffb347', vessel:'diya', nouns:['spark','sparks'],
  stops:[
   {at:0,c:{st:'#0b0612',sm:'#180c1f',sl:'#2a1226',far:'#140a17',mid:'#1d0d1b',near:'#2a1218'}},
   {at:.5,c:{st:'#110818',sm:'#2a1030',sl:'#5a1f38',far:'#21101f',mid:'#2e1222',near:'#45191f'}},
   {at:1,c:{st:'#1a0a24',sm:'#4a1838',sl:'#c2503a',far:'#2e1426',mid:'#46182a',near:'#6a2424'}}],
  svg(r,u){
   let houses='', win='', x=-20;
   while(x<1220){
    const w=(70+r()*90)|0, h=(80+r()*120)|0, top=560-h;
    houses+=`<rect x="${x}" y="${top}" width="${w}" height="${h+60}"/>`;
    if(r()<.6) houses+=`<path d="M${x-6} ${top}L${x+w/2} ${top-30}L${x+w+6} ${top}z"/>`;
    for(let k=0;k<3;k++) if(r()<.75){ const wx=(x+10+r()*(w-30))|0, wy=(top+14+r()*(h-46))|0, t=(r()*.85).toFixed(2); win+=`<rect x="${wx}" y="${wy}" width="12" height="16" rx="2" style="opacity:clamp(0,(var(--p) - ${t}) * 6,1)"/>`; }
    x+=w+((r()*12)|0);
   }
   const qp=(a,c,b,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*c[1]+t*t*b[1]];
   let tor='';
   [[[0,70],[300,150],[600,80]],[[600,80],[900,10],[1200,70]]].forEach(([a,c,b])=>{ for(let i=0;i<12;i++){ const p=qp(a,c,b,i/12), px=p[0].toFixed(0), py=p[1]; tor+=i%2?`<ellipse cx="${px}" cy="${(py+16).toFixed(0)}" rx="5" ry="13" fill="#2f7d3a"/>`:`<circle cx="${px}" cy="${(py+8).toFixed(0)}" r="10" fill="#ff9f1c"/><circle cx="${px}" cy="${(py+8).toFixed(0)}" r="5" fill="#ffc24b"/>`; } });
   let rg='';
   [[86,18,'#e0407a',14],[60,14,'#2ec4b6',11],[36,9,'#ffb020',9]].forEach(([R,n,c,s])=>{ for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, cx=(Math.cos(a)*R).toFixed(1), cy=(Math.sin(a)*R).toFixed(1); rg+=`<ellipse cx="${cx}" cy="${cy}" rx="${s}" ry="${(s/2.2).toFixed(1)}" transform="rotate(${(a*180/Math.PI).toFixed(1)} ${cx} ${cy})" fill="${c}"/>`; } });
   for(let i=0;i<24;i++){ const a=i/24*Math.PI*2; rg+=`<circle cx="${(Math.cos(a)*106).toFixed(1)}" cy="${(Math.sin(a)*106).toFixed(1)}" r="3.5" fill="#fff4e0"/>`; }
   rg+=`<circle r="16" fill="#fff4e0"/><circle r="8" fill="#e0407a"/>`;
   const xs=[280,360,440,520,600,680,760,840,920], order=xs.map((v,i)=>[Math.abs(v-600)+i*.01,i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
   let diyas='';
   xs.forEach((dx,i)=>{ const t=(order.indexOf(i)/9*.88).toFixed(2), op=`clamp(0,(var(--p) - ${t}) * 8,1)`; diyas+=`<g transform="translate(${dx} 602)"><circle cy="-24" r="36" fill="url(#${u}g)" style="opacity:${op}"/><path d="M-20 -6Q0 12 20 -6Q12 -10 0 -9Q-12 -10 -20 -6z" fill="#b5562e"/><path d="M-20 -6Q0 2 20 -6" stroke="#e3955f" stroke-width="2" fill="none"/><path d="M0 -10q7-12 0-26q-7 14 0 26z" fill="#ffb347" style="opacity:${op}"/><path d="M0 -12q3-6 0-12q-3 6 0 12z" fill="#fff1c4" style="opacity:${op}"/></g>`; });
   let kan=''; [[260,-2],[420,-7],[700,-4],[880,-10],[1000,-1],[560,-12]].forEach(([kx,d])=>{ kan+=`<g class="pk-kandil" style="animation-delay:${d}s"><g transform="translate(${kx} 600)"><rect x="-13" y="-34" width="26" height="34" rx="5" fill="#ff7a3c"/><rect x="-8" y="-28" width="16" height="22" rx="3" fill="#ffd27a"/></g></g>`; });
   let fw=''; [[300,180,'#ffd166',0],[900,150,'#ff6f91',-1],[620,100,'#7bdff2',-1.8]].forEach(([cx,cy,c,d])=>{ let dots=''; for(let i=0;i<16;i++){ const a=i/16*Math.PI*2; dots+=`<circle cx="${(cx+Math.cos(a)*70).toFixed(0)}" cy="${(cy+Math.sin(a)*70).toFixed(0)}" r="4" fill="${c}"/>`; } fw+=`<g class="pk-burst" style="animation-delay:${d}s">${dots}</g>`; });
   return `<defs><radialGradient id="${u}g"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff9f1c" stop-opacity=".35"/><stop offset="1" stop-color="#ff9f1c" stop-opacity="0"/></radialGradient></defs>
<g style="opacity:.6">${starsSvg(r,60,380)}</g>
<g class="pk-rv">${fw}</g>
<g style="fill:var(--far)">${houses}</g><g fill="#ffcf70">${win}</g>
<path style="fill:var(--mid)" d="M0 600H1200V646H0z"/>
<path style="fill:var(--near)" d="M0 800V640H1200V800z"/>
<g transform="translate(600 724) scale(1 .42)" style="opacity:calc(.12 + var(--p) * .88)">${rg}</g>
${diyas}
<g class="pk-rv">${kan}</g>
<path d="M0 70Q300 150 600 80T1200 70" fill="none" stroke="#6b3f1f" stroke-width="3"/><g style="opacity:calc(.5 + var(--p) * .5)">${tor}</g>`;
  }},
 sky:{ name:'Under the stars', blurb:'City lights fade and the Milky Way comes out.', catch:'#e8f0ff', vessel:'lantern', nouns:['falling star','falling stars'],
  stops:[
   {at:0,c:{st:'#2a2f4a',sm:'#5a4f6a',sl:'#c98a6a',far:'#232638',mid:'#1a1c2c',near:'#101220'}},
   {at:.5,c:{st:'#141a33',sm:'#252b4d',sl:'#4a4a6e',far:'#161a2e',mid:'#10132a',near:'#0a0c18'}},
   {at:1,c:{st:'#03050d',sm:'#0a1230',sl:'#1b2550',far:'#0a0e20',mid:'#070a18',near:'#04060d'}}],
  svg(r,u){
   let mw=''; for(let i=0;i<260;i++){ const t=r(), x=t*1400-100, y=80+t*300+(r()-.5)*110; mw+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r()*1.3+.3).toFixed(1)}" fill="#fff" opacity="${(r()*.5+.2).toFixed(2)}"/>`; }
   let glow=''; for(let i=0;i<7;i++){ const t=i/6, x=(-100+t*1400)|0, y=(80+t*300)|0; glow+=`<ellipse cx="${x}" cy="${y}" rx="190" ry="60" transform="rotate(12 ${x} ${y})" fill="url(#${u}m)"/>`; }
   let city='', lights='', x=0;
   while(x<1200){ const w=(30+r()*60)|0, h=(30+r()*110)|0; city+=`<rect x="${x}" y="${620-h}" width="${w}" height="${h+30}"/>`; for(let k=0;k<4;k++) if(r()<.7){ const t=(.1+r()*.6).toFixed(2); lights+=`<rect x="${(x+4+r()*(w-12))|0}" y="${(620-h+6+r()*(h-16))|0}" width="5" height="6" style="opacity:clamp(0,(${t} - var(--p)) * 6,1)"/>`; } x+=w+((r()*6)|0); }
   const shoot=[[1150,60,0],[980,140,-2],[1250,220,-3.6]].map(([sx,sy,d])=>`<path class="pk-shoot" d="M${sx} ${sy}l-70 36" stroke="#fff" stroke-width="2.5" stroke-linecap="round" style="animation-delay:${d}s"/>`).join('');
   return `<defs><radialGradient id="${u}m"><stop offset="0" stop-color="#cdd6ff" stop-opacity=".35"/><stop offset="1" stop-color="#cdd6ff" stop-opacity="0"/></radialGradient></defs>
<g style="opacity:clamp(0,(var(--p) - .4) * 1.8,1)">${glow}${mw}</g>
${starsSvg(r,170,560,true)}
<path d="M905 128a42 42 0 1 0 30 70a34 34 0 1 1 -30 -70z" fill="#f4efe0" style="opacity:var(--p)"/>
<g class="pk-rv">${shoot}</g>
<g style="fill:var(--far)">${city}</g><g fill="#ffd89a">${lights}</g>
<path style="fill:var(--mid)" d="M0 660Q300 630 600 652T1200 640V700H0z"/>
<path style="fill:var(--near)" d="M0 800V690Q260 640 520 676Q700 700 900 664Q1080 634 1200 660V800z"/>
<g style="fill:var(--near);stroke:var(--near)"><path d="M560 680v-36" stroke-width="6"/><circle cx="560" cy="626" r="24" stroke="none"/><circle cx="545" cy="640" r="16" stroke="none"/><circle cx="578" cy="638" r="18" stroke="none"/><circle cx="676" cy="646" r="8" stroke="none"/><path d="M664 690q0-24 12-34q12 10 12 34z" stroke="none"/></g>`;
  }}
};

/* ---------- wrappers: the thing they open first ---------- */
const WRAPS={
 pocket:{ name:'Cloth pocket', cta:'Open the pocket', bg:'#0d3f49', intro:'Someone left you a pocket.',
  svg:()=>`<svg class="pk-wsvg" viewBox="0 0 320 300" aria-hidden="true"><ellipse cx="160" cy="288" rx="118" ry="9" fill="#000" opacity=".28"/><path d="M34 60H286V196Q286 266 160 278Q34 266 34 196Z" fill="#d0345a"/><path d="M226 60H286V196Q286 266 160 278Q240 258 244 196V60Z" fill="#000" opacity=".12"/><path d="M48 74H272V194Q272 252 160 263Q48 252 48 194Z" fill="none" stroke="#ffc15e" stroke-width="3" stroke-dasharray="9 8" stroke-linecap="round"/><path d="M66 140Q160 122 254 140M66 170Q160 152 254 170" fill="none" stroke="#fff3e6" stroke-width="2" stroke-dasharray="6 7" opacity=".5"/><g fill="none" stroke="#ffc15e" stroke-width="2.5" stroke-linecap="round"><circle cx="160" cy="216" r="14" stroke-dasharray="4 4"/><path d="M160 192v-8M160 240v8M136 216h-8M184 216h8M143 199l-6-6M177 199l6-6M143 233l-6 6M177 233l6 6"/></g><g class="pk-part pk-flap"><path d="M26 50H294V92Q160 142 26 92Z" fill="#a8203f"/><path d="M38 60H282V88Q160 130 38 88Z" fill="none" stroke="#ffc15e" stroke-width="3" stroke-dasharray="9 8" stroke-linecap="round"/><circle cx="160" cy="112" r="13" fill="#ffc15e" stroke="#9a6a16" stroke-width="2"/><path d="M155 107l10 10M165 107l-10 10" stroke="#9a6a16" stroke-width="2"/></g><path d="M272 94q24 26 16 66" fill="none" stroke="#fff3e6" stroke-width="1.5"/><g transform="rotate(8 286 182)"><rect x="242" y="160" width="90" height="40" rx="7" fill="#fff7ec"/><circle cx="254" cy="180" r="4" fill="#0d3f49"/><text class="pk-tagtext" x="294" y="187" text-anchor="middle" font-family="Kalam,cursive" font-size="17" fill="#0d3f49"></text></g></svg>`},
 letter:{ name:'Sealed letter', cta:'Break the seal', bg:'#4a1531', intro:'A letter came for you.',
  svg:()=>`<svg class="pk-wsvg" viewBox="0 0 320 260" aria-hidden="true"><ellipse cx="160" cy="246" rx="128" ry="8" fill="#000" opacity=".28"/><path d="M40 70H280V226H40Z" fill="#d98597"/><g class="pk-part pk-card" style="transition-delay:.5s"><rect x="58" y="78" width="204" height="130" rx="6" fill="#fff7ec"/><path d="M80 104h160M80 126h126M80 148h146" stroke="#d9c7b4" stroke-width="3" stroke-linecap="round"/></g><path d="M40 70L152 152L40 226Z" fill="#f2b8c3"/><path d="M280 70L168 152L280 226Z" fill="#f2b8c3"/><path d="M40 226L160 140L280 226Z" fill="#f6c9d0"/><g class="pk-part pk-flap" style="transition-delay:.2s"><path d="M40 70L160 156L280 70Z" fill="#e9a3b2"/><path d="M40 70L160 156L280 70" fill="none" stroke="#c96f84" stroke-width="2"/></g><g class="pk-part pk-seal"><circle cx="160" cy="154" r="22" fill="#8e1b3a"/><circle cx="160" cy="154" r="15" fill="none" stroke="#b8395a" stroke-width="2"/><text class="pk-initial" x="160" y="161" text-anchor="middle" font-family="Kalam,cursive" font-size="20" font-weight="700" fill="#f6c9d0"></text></g><text class="pk-tagtext" x="268" y="214" text-anchor="end" font-family="Kalam,cursive" font-size="20" fill="#7a2a40"></text></svg>`},
 box:{ name:'Gift box', cta:'Lift the lid', bg:'#3d2316', intro:'There is a box with your name on it.',
  svg:()=>`<svg class="pk-wsvg" viewBox="0 0 320 300" aria-hidden="true"><ellipse cx="160" cy="288" rx="122" ry="9" fill="#000" opacity=".3"/><g class="pk-part pk-rays" style="opacity:0"><path d="M160 140L100 20M160 140L160 0M160 140L220 20M160 140L60 70M160 140L260 70" stroke="#ffe9a8" stroke-width="10" stroke-linecap="round" opacity=".7"/></g><rect x="62" y="132" width="196" height="148" rx="6" fill="#2a8c82"/><rect x="200" y="132" width="58" height="148" fill="#000" opacity=".12"/><g fill="#fff7ec" opacity=".22"><circle cx="92" cy="168" r="7"/><circle cx="122" cy="220" r="7"/><circle cx="96" cy="256" r="7"/><circle cx="214" cy="176" r="7"/><circle cx="236" cy="232" r="7"/><circle cx="200" cy="262" r="7"/></g><rect x="148" y="132" width="24" height="148" fill="#ffc15e"/><g class="pk-part pk-lid"><rect x="50" y="98" width="220" height="40" rx="6" fill="#33a397"/><rect x="148" y="98" width="24" height="40" fill="#ffc15e"/><g class="pk-part pk-bow"><path d="M160 98C128 62 104 88 126 102C138 110 152 104 160 98Z" fill="#ffb020"/><path d="M160 98C192 62 216 88 194 102C182 110 168 104 160 98Z" fill="#ffb020"/><circle cx="160" cy="98" r="8" fill="#e08a00"/></g></g><path d="M258 150q26 8 30 40" fill="none" stroke="#fff3e6" stroke-width="1.5"/><g transform="rotate(10 290 206)"><rect x="250" y="186" width="90" height="40" rx="7" fill="#fff7ec"/><circle cx="262" cy="206" r="4" fill="#3d2316"/><text class="pk-tagtext" x="300" y="213" text-anchor="middle" font-family="Kalam,cursive" font-size="17" fill="#3d2316"></text></g></svg>`}
};

/* ---------- vessels for the "catch the lights" task ---------- */
const VES={
 lantern:{ name:'lantern', verb:'light', done:'The lantern is lit.', svg:`<svg viewBox="0 0 90 120" aria-hidden="true"><path d="M33 18q0-14 12-14t12 14" fill="none" stroke="#d9b27a" stroke-width="3"/><path d="M24 18h42l6 10H18z" fill="#6b3f26"/><path d="M21 28h48q7 36-3 72H24q-10-36-3-72z" fill="#ffc15e" fill-opacity=".14" stroke="#d9b27a" stroke-width="2"/><path class="pk-lit" d="M45 50q13 18 0 36q-13-18 0-36z" fill="#ffd27a"/><path class="pk-lit" d="M45 62q6 9 0 18q-6-9 0-18z" fill="#fff6d0"/><path d="M18 100h54l-5 11H23z" fill="#6b3f26"/></svg>`},
 diya:{ name:'diya', verb:'light', done:'The diya is lit.', svg:`<svg viewBox="0 0 90 120" aria-hidden="true"><path class="pk-lit" d="M45 80q14-20 0-44q-14 24 0 44z" fill="#ffb347"/><path class="pk-lit" d="M45 76q6-10 0-22q-6 12 0 22z" fill="#fff1c4"/><path d="M6 84q39 34 78 0q-14-6-39-6t-39 6z" fill="#b5562e"/><path d="M6 84q39 10 78 0" fill="none" stroke="#e3955f" stroke-width="3"/><path d="M84 84q8-2 4-10" fill="none" stroke="#b5562e" stroke-width="5" stroke-linecap="round"/><g fill="#ffd9a8"><circle cx="30" cy="96" r="2.5"/><circle cx="45" cy="99" r="2.5"/><circle cx="60" cy="96" r="2.5"/></g></svg>`},
 jar:{ name:'glass jar', verb:'fill', done:'The jar is glowing.', svg:`<svg viewBox="0 0 90 120" aria-hidden="true"><rect x="26" y="8" width="38" height="12" rx="3" fill="#8a6a4a"/><path d="M28 20h34v6q14 8 14 26v50q0 12-12 12H26q-12 0-12-12V52q0-18 14-26z" fill="#e8f4ff" fill-opacity=".16" stroke="#cfe3f2" stroke-width="2.5"/><g class="pk-lit" style="fill:var(--c)"><circle cx="34" cy="92" r="4"/><circle cx="48" cy="86" r="5"/><circle cx="60" cy="94" r="3.5"/><circle cx="40" cy="74" r="3"/><circle cx="56" cy="70" r="4"/><circle cx="46" cy="58" r="3"/></g><path d="M22 50q-2 20 0 40" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></svg>`},
 orb:{ name:'crystal orb', verb:'charge', done:'The orb is charged.', svg:`<svg viewBox="0 0 90 120" aria-hidden="true"><path d="M22 104h46l-6-12H28z" fill="#3a3550"/><path d="M16 114h58l-6-10H22z" fill="#2a2640"/><circle cx="45" cy="56" r="34" fill="#cfe9ff" fill-opacity=".12" stroke="#bcd7f0" stroke-width="2.5"/><g class="pk-lit"><circle cx="45" cy="56" r="22" style="fill:var(--c)" opacity=".55"/><circle cx="45" cy="56" r="10" fill="#fff"/><path d="M45 34v44M23 56h44M30 41l30 30M60 41l-30 30" style="stroke:var(--c)" stroke-width="2" opacity=".8"/></g><path d="M28 40q6-10 18-12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/></svg>`},
 pot:{ name:'clay pot', verb:'fill', done:'The pot is full.', svg:`<svg viewBox="0 0 90 120" aria-hidden="true"><path d="M45 36C18 36 6 66 14 90c8 22 54 22 62 0 8-24-4-54-31-54z" fill="#b5562e"/><path d="M33 26h24v12H33z" fill="#9c4826"/><path d="M29 22h32v6H29z" fill="#c7693b"/><path d="M16 70q29 10 58 0M14 80q31 10 62 0" fill="none" stroke="#e3955f" stroke-width="2.5"/><ellipse class="pk-lit" cx="45" cy="24" rx="14" ry="3.5" fill="#d6f1ff"/><g class="pk-lit" fill="#d6f1ff"><circle cx="38" cy="14" r="2"/><circle cx="52" cy="10" r="2.5"/><circle cx="45" cy="4" r="1.8"/></g></svg>`}
};

/* ---------- the small tasks ---------- */
const STEPS={
 lights:{ name:'Catch the lights', blurb:'Tap floating lights to fill the lamp.', fields:[{k:'count',label:'How many to catch',type:'range',min:3,max:9,def:5}],
  run(api,cfg){
   const n=clampInt(cfg.count,3,9,5), V=VES[api.world.vessel]||VES.lantern, one=api.world.nouns[0], many=api.world.nouns[1];
   api.stage.innerHTML=`<div class="pk-ffs"></div><div class="pk-vessel" style="--c:${api.world.catch}"><div class="pk-vglow"></div>${V.svg}</div>`;
   const box=api.stage.querySelector('.pk-ffs'), ves=api.stage.querySelector('.pk-vessel');
   let lit=0, raf=0, live=true;
   const flies=Array.from({length:n+3},()=>{
    const b=document.createElement('button'); b.type='button'; b.className='pk-ff'; b.style.setProperty('--c',api.world.catch); b.setAttribute('aria-label',one); box.appendChild(b);
    const f={b,x:.1+Math.random()*.8,y:.1+Math.random()*.8,a:Math.random()*6.28,ph:Math.random()*6.28,sp:.7+Math.random()*.6,gone:false};
    b.addEventListener('click',()=>grab(f));
    return f;
   });
   api.say(`Catch ${n} ${many} to ${V.verb} the ${V.name}.`);
   let last=performance.now();
   const loop=t=>{
    if(!live) return;
    const dt=Math.min(.05,(t-last)/1000), W=box.clientWidth, H=box.clientHeight, v=api.rm?.025:.09; last=t;
    for(const f of flies){
     if(f.gone) continue;
     f.a+=Math.sin(t/800+f.ph)*1.4*dt; f.x+=Math.cos(f.a)*v*f.sp*dt; f.y+=Math.sin(f.a)*v*f.sp*dt*1.3;
     if(f.x<.05||f.x>.95){ f.a=Math.PI-f.a; f.x=Math.min(.95,Math.max(.05,f.x)); }
     if(f.y<.06||f.y>.94){ f.a=-f.a; f.y=Math.min(.94,Math.max(.06,f.y)); }
     f.b.style.transform=`translate(${(f.x*W-24).toFixed(1)}px,${(f.y*H-24).toFixed(1)}px)`;
     f.b.style.opacity=(.6+.4*Math.sin(t/380+f.ph)).toFixed(2);
    }
    raf=requestAnimationFrame(loop);
   };
   raf=requestAnimationFrame(loop);
   function grab(f){
    if(f.gone||lit>=n||!live) return;
    f.gone=true; lit++;
    api.tone(api.notes[(lit-1)%5]*(lit>5?2:1),1.3,'sine',.15);
    const L=ves.getBoundingClientRect(), B=box.getBoundingClientRect(), k=lit;
    f.b.disabled=true;
    f.b.style.transition='transform .7s cubic-bezier(.5,0,.3,1),opacity .7s';
    f.b.style.transform=`translate(${(L.left-B.left+L.width/2-24).toFixed(1)}px,${(L.top-B.top+L.height*.5-24).toFixed(1)}px) scale(.35)`;
    f.b.style.opacity='0';
    api.T(()=>{ f.b.remove(); ves.style.setProperty('--lit',String(k/n)); },650);
    if(lit<n){ const m=n-lit; api.say(`${m} more ${m===1?one:many}.`); }
    else api.done(V.done);
   }
   return ()=>{ live=false; cancelAnimationFrame(raf); };
  }},
 rings:{ name:'Turn the rings', blurb:'Line up three rings under the star.', fields:[],
  run(api){
   api.stage.classList.add('pk-center');
   const names=['outer','middle','inner'];
   api.stage.innerHTML=`<svg class="pk-gate" viewBox="-185 -185 370 370" role="group" aria-label="A gate of three rings"><circle class="pk-rim" r="160"/>${[134,90,46].map((R,i)=>`<g class="pk-ring" tabindex="0" role="button" aria-label="Turn the ${names[i]} ring"><circle class="pk-band pk-b${i}" r="${R}"/><circle class="pk-stitch" r="${R}"/><path class="pk-petal" d="M0 ${-R-16}Q13 ${-R} 0 ${-R+16}Q-13 ${-R} 0 ${-R-16}z"/></g>`).join('')}<circle r="20" fill="#ffc15e"/><path class="pk-axis" d="M0-156V-24"/><path d="M0-182l5 9 10 3-10 3-5 9-5-9-10-3 10-3z" fill="${api.world.catch}"/></svg>`;
   const gate=api.stage.querySelector('.pk-gate'), rings=[...gate.querySelectorAll('.pk-ring')];
   const rot=[0,0,0].map(()=>90*(1+Math.floor(Math.random()*3))), cur=[0,0,0], tok=[0,0,0];
   let live=true;
   const spin=i=>{
    const from=cur[i], to=rot[i], t0=performance.now(), dur=api.rm?1:460, my=++tok[i];
    const f=t=>{ if(my!==tok[i]||!live) return; const k=Math.min(1,(t-t0)/dur), e=1-(1-k)**3; cur[i]=from+(to-from)*e; rings[i].setAttribute('transform',`rotate(${cur[i].toFixed(2)})`); if(k<1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
   };
   rings.forEach((g,i)=>spin(i));
   const aligned=()=>rot.every(x=>x%360===0);
   api.say('Tap each ring until its petal points up at the star.');
   rings.forEach((g,i)=>{
    const turn=()=>{
     if(!live||aligned()) return;
     rot[i]+=90; api.tone(api.notes[i+1]/2,.6,'triangle',.12); spin(i);
     if(aligned()){ api.T(()=>api.chord([523.25,659.25,783.99,1046.5]),350); api.T(()=>gate.classList.add('open'),550); api.done('The gate is open.',2000); }
    };
    g.addEventListener('click',turn);
    g.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); turn(); } });
   });
   return ()=>{ live=false; };
  }},
 melody:{ name:'Echo the melody', blurb:'Repeat a short tune on river stones.', fields:[{k:'length',label:'Notes to repeat',type:'range',min:3,max:6,def:4}],
  run(api,cfg){
   const L=clampInt(cfg.length,3,6,4);
   api.stage.classList.add('pk-low');
   api.stage.innerHTML=`<div class="pk-stones">${[1,2,3,4,5].map(n=>`<button type="button" class="pk-stone" aria-label="Stone ${n}" disabled></button>`).join('')}</div><button type="button" class="pk-ghost" disabled>Show me again</button>`;
   const wrap=api.stage.querySelector('.pk-stones'), stones=[...wrap.children], again=api.stage.querySelector('.pk-ghost');
   const seq=[]; let pos=0, busy=true, live=true;
   { let last=-1; for(let i=0;i<L;i++){ let k; do{ k=Math.floor(Math.random()*5); }while(k===last); seq.push(k); last=k; } }
   const flash=(k,ms=430)=>{ stones[k].classList.add('lit'); api.tone(api.notes[k],1,'sine',.18); api.T(()=>stones[k].classList.remove('lit'),ms); };
   const lock=on=>{ busy=on; stones.forEach(s=>{ s.disabled=on; }); again.disabled=on; };
   const show=()=>{ lock(true); pos=0; seq.forEach((k,i)=>api.T(()=>{ if(live) flash(k); },i*700)); api.T(()=>{ if(!live) return; lock(false); api.say(`Your turn. ${L} stones.`); },seq.length*700+250); };
   api.say('Watch the stones, then tap them in the same order.');
   api.T(()=>{ if(live) show(); },1200);
   stones.forEach((s,k)=>s.addEventListener('click',()=>{
    if(busy||!live) return;
    flash(k,280);
    if(k===seq[pos]){
     pos++;
     if(pos===seq.length){ lock(true); wrap.classList.add('done'); api.T(()=>api.chord([392,493.88,587.33,783.99]),300); api.done('The river carries you across.',2200); }
    }else{ lock(true); wrap.classList.add('miss'); api.say('Close. Watch again.'); api.T(()=>{ wrap.classList.remove('miss'); if(live) show(); },1000); }
   }));
   again.addEventListener('click',()=>{ if(!busy&&live) show(); });
   return ()=>{ live=false; };
  }},
 riddle:{ name:'Answer a riddle', blurb:'A question only they can answer.', fields:[{k:'q',label:'Question',type:'text',def:'Where did we first meet?'},{k:'a',label:'Answers that count (separate with |)',type:'text',def:'library'},{k:'hint',label:'Hint after two wrong tries',type:'text',def:''}],
  run(api,cfg){
   const raw=String(cfg.a||'').split('|').map(s=>s.trim()).filter(Boolean), ok=raw.map(norm).filter(Boolean);
   api.stage.classList.add('pk-center');
   api.stage.innerHTML=`<form class="pk-card2" novalidate><p class="pk-q"></p><input class="pk-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" aria-label="Your answer" placeholder="Type your answer"><div class="pk-row"><button type="submit">Try</button><button type="button" class="pk-ghost pk-show" hidden>Show me</button></div><p class="pk-hintline" hidden></p></form>`;
   const form=api.stage.querySelector('form'), inp=form.querySelector('.pk-in'), hintEl=form.querySelector('.pk-hintline'), showBtn=form.querySelector('.pk-show');
   form.querySelector('.pk-q').textContent=String(cfg.q||'').trim()||'What is the secret word?';
   let tries=0, live=true, solved=false;
   const win=()=>{ solved=true; inp.classList.remove('bad'); inp.classList.add('ok'); inp.disabled=true; api.chord([523.25,659.25,783.99]); api.done('Yes. That is it.',1800); };
   form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!live||solved) return;
    const v=norm(inp.value); if(!v) return;
    if(!ok.length||ok.includes(v)){ win(); return; }
    tries++; inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); api.tone(196,.5,'triangle',.1);
    if(tries>=2&&cfg.hint){ hintEl.textContent='Hint: '+cfg.hint; hintEl.hidden=false; }
    if(tries>=3&&raw.length) showBtn.hidden=false;
    api.say(tries>=2?'Not quite. Take a breath and try again.':'Not quite. Try again.');
   });
   showBtn.addEventListener('click',()=>{ if(!live||solved) return; inp.value=raw[0]; win(); });
   api.say('Type your answer, then tap Try.');
   let coarse=false; try{ coarse=matchMedia('(pointer: coarse)').matches; }catch(e){}
   if(!coarse) api.T(()=>{ if(live) try{ inp.focus({preventScroll:true}); }catch(e){} },400);
   return ()=>{ live=false; };
  }},
 scratch:{ name:'Rub to reveal', blurb:'Rub away frost to find a hidden line.', fields:[{k:'text',label:'Hidden line',type:'text',def:'Chai at five. My treat.'}],
  run(api,cfg){
   api.stage.classList.add('pk-center');
   api.stage.innerHTML=`<div class="pk-scrbox"><div class="pk-scr"><p></p><canvas role="img" aria-label="Frosted glass. Rub it, or press Enter, to see what is under it."></canvas></div><button type="button" class="pk-go" hidden>Keep going</button></div>`;
   const wrap=api.stage.querySelector('.pk-scr'), cv=wrap.querySelector('canvas'), go=api.stage.querySelector('.pk-go');
   wrap.querySelector('p').textContent=String(cfg.text||'').trim()||'You are loved.';
   let live=true, ctx=null, dpr=1, cleared=false, moves=0, last=null;
   const paint=()=>{
    const r=cv.getBoundingClientRect(); dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=Math.max(1,Math.round(r.width*dpr)); cv.height=Math.max(1,Math.round(r.height*dpr));
    ctx=cv.getContext('2d');
    const g=ctx.createLinearGradient(0,0,cv.width,cv.height); g.addColorStop(0,'#d4e4ea'); g.addColorStop(1,'#a9c3cc');
    ctx.fillStyle=g; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.fillStyle='rgba(255,255,255,.35)';
    for(let i=0;i<260;i++){ ctx.beginPath(); ctx.arc(Math.random()*cv.width,Math.random()*cv.height,(Math.random()*2.2+.6)*dpr,0,6.283); ctx.fill(); }
    ctx.fillStyle='#24515c'; ctx.font=`600 ${Math.round(18*dpr)}px Figtree, system-ui, sans-serif`; ctx.textAlign='center';
    ctx.fillText('Rub here',cv.width/2,cv.height/2+6*dpr);
    ctx.globalCompositeOperation='destination-out'; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=46*dpr;
   };
   api.T(paint,40);
   const pt=e=>{ const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)*dpr,(e.clientY-r.top)*dpr]; };
   const rub=(a,b)=>{ if(!ctx) return; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); };
   const check=()=>{
    if(!ctx||cleared) return;
    const w=cv.width, h=cv.height, data=ctx.getImageData(0,0,w,h).data;
    let clear=0, n=0; const sx=Math.max(1,Math.floor(w/40)), sy=Math.max(1,Math.floor(h/22));
    for(let y=0;y<h;y+=sy) for(let x=0;x<w;x+=sx){ n++; if(data[(y*w+x)*4+3]<40) clear++; }
    if(clear/n>.5){ cleared=true; cv.classList.add('gone'); api.chord([523.25,659.25,783.99]); api.say('There it is.'); go.hidden=false; try{ go.focus({preventScroll:true}); }catch(e){} }
   };
   cv.addEventListener('pointerdown',e=>{ if(cleared) return; try{ cv.setPointerCapture(e.pointerId); }catch(_){} last=pt(e); rub(last,[last[0]+.1,last[1]]); });
   cv.addEventListener('pointermove',e=>{ if(cleared||!last) return; const p=pt(e); rub(last,p); last=p; if(++moves%8===0) check(); });
   const up=()=>{ last=null; check(); };
   cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
   cv.tabIndex=0;
   cv.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&!cleared&&ctx){ e.preventDefault(); ctx.fillRect(0,0,cv.width,cv.height); check(); } });
   go.addEventListener('click',()=>{ if(live) api.done('',300); });
   api.say('Rub the frost with your finger.');
   return ()=>{ live=false; };
  }},
 hold:{ name:'Hold to bloom', blurb:'Press and hold until a flower opens.', fields:[{k:'label',label:'Words under the flower',type:'text',def:'Hold to make a wish'}],
  run(api,cfg){
   api.stage.classList.add('pk-center');
   const petals=Array.from({length:8},(_,i)=>`<ellipse cx="60" cy="38" rx="9" ry="20" transform="rotate(${i*45} 60 60)"/>`).join('');
   api.stage.innerHTML=`<div class="pk-holdbox"><button type="button" class="pk-bud"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="pk-rbg" cx="60" cy="60" r="56"/><circle class="pk-rfg" cx="60" cy="60" r="56" pathLength="100" stroke-dashoffset="100"/><g class="pk-bloom" fill="#ff9fb0">${petals}</g><circle cx="60" cy="60" r="10" fill="#ffc15e"/></svg></button><p class="pk-holdl"></p></div>`;
   const btn=api.stage.querySelector('.pk-bud'), fg=btn.querySelector('.pk-rfg'), bloom=btn.querySelector('.pk-bloom');
   const text=String(cfg.label||'').trim()||'Hold to make a wish';
   api.stage.querySelector('.pk-holdl').textContent=text; btn.setAttribute('aria-label',text+'. Press and hold.');
   let k=0, holding=false, live=true, raf=0, last=performance.now(), mark=0, finished=false;
   const draw=()=>{ fg.setAttribute('stroke-dashoffset',(100-k*100).toFixed(1)); bloom.setAttribute('transform',`translate(60 60) scale(${(.25+.75*k).toFixed(3)}) rotate(${(k*40).toFixed(1)}) translate(-60 -60)`); };
   const loop=t=>{
    if(!live) return;
    const dt=Math.min(.05,(t-last)/1000); last=t;
    if(!finished){
     k=Math.max(0,Math.min(1,k+(holding?dt/2.4:-dt/1.2)));
     const m=Math.floor(k*4);
     if(holding&&m>mark){ mark=m; api.tone(api.notes[Math.min(4,m)],.8,'sine',.12); }
     if(!holding) mark=Math.floor(k*4);
     draw();
     if(k>=1){ finished=true; api.chord([523.25,659.25,783.99,1046.5]); api.done('It opened. Wish made.',2000); }
    }
    raf=requestAnimationFrame(loop);
   };
   raf=requestAnimationFrame(loop); draw();
   btn.addEventListener('pointerdown',e=>{ e.preventDefault(); try{ btn.setPointerCapture(e.pointerId); }catch(_){} holding=true; });
   const off=()=>{ holding=false; };
   btn.addEventListener('pointerup',off); btn.addEventListener('pointercancel',off); btn.addEventListener('lostpointercapture',off);
   btn.addEventListener('keydown',e=>{ if((e.key===' '||e.key==='Enter')&&!e.repeat){ e.preventDefault(); holding=true; } });
   btn.addEventListener('keyup',e=>{ if(e.key===' '||e.key==='Enter') holding=false; });
   btn.addEventListener('contextmenu',e=>e.preventDefault());
   api.say('Press and hold the flower until it opens.');
   return ()=>{ live=false; cancelAnimationFrame(raf); };
  }},
 dots:{ name:'Join the dots', blurb:'Tap numbers in order to draw a shape.', fields:[{k:'shape',label:'Shape',type:'select',options:[['heart','Heart'],['star','Star'],['home','Home']],def:'heart'}],
  run(api,cfg){
   const SH={
    heart:[[50,86],[22,60],[12,40],[18,24],[32,16],[44,20],[50,30],[56,20],[68,16],[82,24],[88,40],[78,60]],
    star:Array.from({length:10},(_,i)=>{ const a=-Math.PI/2+i*Math.PI/5, R=i%2?17:40; return [+(50+Math.cos(a)*R).toFixed(1),+(54+Math.sin(a)*R).toFixed(1)]; }),
    home:[[20,86],[20,46],[50,18],[80,46],[80,86],[60,86],[60,62],[40,62],[40,86]]
   };
   const name=SH[cfg.shape]?cfg.shape:'heart', P=SH[name];
   api.stage.classList.add('pk-center');
   api.stage.innerHTML=`<svg class="pk-dots" viewBox="0 0 100 100" role="group" aria-label="Numbered dots"><path class="pk-shapefill" d="M${P.map(p=>p.join(' ')).join('L')}Z"/><path class="pk-trail" d=""/>${P.map((p,i)=>`<g class="pk-dot" tabindex="0" role="button" aria-label="Dot ${i+1}"><circle class="h" cx="${p[0]}" cy="${p[1]}" r="6.5"/><circle class="v" cx="${p[0]}" cy="${p[1]}" r="2.4"/><text x="${(p[0]+(p[0]<50?-5.5:5.5)).toFixed(1)}" y="${(p[1]-3.5).toFixed(1)}" text-anchor="middle">${i+1}</text></g>`).join('')}</svg>`;
   const svg=api.stage.querySelector('svg'), dots=[...svg.querySelectorAll('.pk-dot')], trail=svg.querySelector('.pk-trail'), fill=svg.querySelector('.pk-shapefill');
   let next=0, live=true, d='';
   const hit=i=>{
    if(!live||next>=P.length) return;
    if(i!==next){ const g=dots[i]; g.classList.add('bad'); api.T(()=>g.classList.remove('bad'),450); api.tone(196,.4,'triangle',.08); api.say(`Find number ${next+1}.`); return; }
    dots[i].classList.add('done'); d+=(next?'L':'M')+P[i].join(' '); trail.setAttribute('d',d);
    api.tone(api.notes[next%5]*(next>=5?2:1),.7,'sine',.14); next++;
    if(next===P.length){ trail.setAttribute('d',d+'Z'); fill.classList.add('on'); api.chord([523.25,659.25,783.99,1046.5]); api.done(`You drew a ${name}.`,2000); }
    else api.say(`Now ${next+1}.`);
   };
   dots.forEach((g,i)=>{ g.addEventListener('click',()=>hit(i)); g.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); hit(i); } }); });
   api.say('Tap the numbers in order, starting at 1.');
   return ()=>{ live=false; };
  }}
};

/* ---------- recipe ---------- */
const IMG_OK=v=>typeof v==='string'&&(/^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_\-./]{0,120}\.(jpe?g|png|webp)$/i.test(v)||/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(v));
function normArt(a){ if(!a||typeof a!=='object') return null; const bg=IMG_OK(a.bg)?a.bg:'', rv=IMG_OK(a.reveal)?a.reveal:''; return bg?{bg,reveal:rv}:null; }
function normLook(l){
  if(!l||typeof l!=='object') return null; const o={};
  if(/^#[0-9a-f]{6}$/i.test(l.catch||'')) o.catch=l.catch.toLowerCase();
  if(Array.isArray(l.nouns)&&l.nouns.length===2&&l.nouns.every(x=>typeof x==='string'&&x.trim())) o.nouns=l.nouns.map(x=>x.trim().slice(0,30));
  if(VES[l.vessel]) o.vessel=l.vessel;
  return Object.keys(o).length?o:null;
}
function normalize(r){
  r=(r&&typeof r==='object')?r:{};
  const s=v=>typeof v==='string'?v:'';
  const steps=(Array.isArray(r.steps)?r.steps:[]).filter(x=>x&&STEPS[x.type]).slice(0,5).map(x=>{
    const o={type:x.type};
    for(const f of STEPS[x.type].fields){
      const v=x[f.k];
      o[f.k]=f.type==='range'?clampInt(v,f.min,f.max,f.def):f.type==='select'?(f.options.some(op=>op[0]===v)?v:f.def):(typeof v==='string'?v.slice(0,160):String(f.def));
    }
    return o;
  });
  const wrap=WRAPS[r.wrap]?r.wrap:'pocket';
  const note=r.note&&typeof r.note==='object'?r.note:{};
  return {
    to:s(r.to).trim().slice(0,40)||'you',
    title:s(r.title).trim().slice(0,60),
    intro:s(r.intro).trim().slice(0,90)||WRAPS[wrap].intro,
    wrap, world:WORLDS[r.world]?r.world:'dawn',
    steps:steps.length?steps:[{type:'lights',count:5},{type:'rings'},{type:'melody',length:4}],
    note:{ title:s(note.title).trim().slice(0,80)||'This is for you.', body:s(note.body).slice(0,900), sign:s(note.sign).trim().slice(0,60) },
    art:normArt(r.art), look:normLook(r.look),
    photo:/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s(r.photo))?r.photo:''
  };
}

/* ---------- the world layer ---------- */
function makeWorld(el,W,u,r){
  el.innerHTML=`<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${W.svg(r,u)}</svg>`;
  let p=0, raf=0;
  const apply=v=>{ p=v; const c=colorsAt(W.stops,v); for(const k in c) el.style.setProperty('--'+k,c[k]); el.style.setProperty('--p',v.toFixed(3)); };
  apply(0);
  return {
    to(target,dur=2600){
      cancelAnimationFrame(raf);
      const from=p, t0=performance.now();
      if(RM()||Math.abs(target-from)<.001){ apply(target); return; }
      const f=t=>{ const k=Math.min(1,(t-t0)/dur), e=k<.5?2*k*k:1-((-2*k+2)**2)/2; apply(from+(target-from)*e); if(k<1) raf=requestAnimationFrame(f); };
      raf=requestAnimationFrame(f);
    },
    destroy(){ cancelAnimationFrame(raf); }
  };
}

const ICON_SND=`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="pk-wave" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="pk-mute" d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

/* ---------- play ---------- */
function play(root,recipe,opts){
  opts=opts||{};
  injectCSS();
  const R=normalize(recipe), u='pk'+(++uid)+'x', rm=RM(), WD=Object.assign({},WORLDS[R.world],R.look||{}), WR=WRAPS[R.wrap], N=R.steps.length;
  let alive=true, stage=0, cleanup=null, timers=[], ac=null, pad=null, muted=!!opts.muted, opening=false;
  const T=(fn,ms)=>{ const id=setTimeout(()=>{ timers=timers.filter(x=>x!==id); if(alive) fn(); },ms); timers.push(id); return id; };
  root.classList.add('pk-root'); root.classList.remove('pk-opening');
  root.innerHTML=`<div class="pk-world"></div><div class="pk-play" hidden><div class="pk-bar"><p class="pk-name"></p><ol class="pk-seam" aria-label="Tasks done"></ol><button type="button" class="pk-snd" aria-pressed="false" aria-label="Sound">${ICON_SND}</button></div><div class="pk-stage"></div><div class="pk-guide" aria-live="polite"><p></p></div></div><div class="pk-wrap" style="--wbg:${WR.bg}"><h1></h1>${WR.svg(u)}<button type="button" class="pk-open">${esc(WR.cta)}</button><p class="pk-hint">Best with sound on.</p></div><div class="pk-note" hidden><div class="pk-paper"><img class="pk-photo" alt="A photo from the sender" hidden><h2></h2><div class="pk-body"></div><p class="pk-sig"></p><div class="pk-acts"><button type="button" class="pk-again">Walk it again</button><button type="button" class="pk-out pk-look">Just look</button></div></div></div><button type="button" class="pk-back" hidden>Read the note</button>`;
  const q=s=>root.querySelector(s);
  const worldEl=q('.pk-world'), playEl=q('.pk-play'), stageEl=q('.pk-stage'), sayEl=q('.pk-guide p'), wrapEl=q('.pk-wrap'), note=q('.pk-note'), back=q('.pk-back'), snd=q('.pk-snd');
  const tagName=R.to.length>14?R.to.slice(0,13)+'…':R.to;
  q('.pk-wrap h1').textContent=R.intro;
  root.querySelectorAll('.pk-tagtext').forEach(t=>{ t.textContent='for '+tagName; });
  root.querySelectorAll('.pk-initial').forEach(t=>{ t.textContent=(R.to.trim().charAt(0)||'Y').toUpperCase(); });
  q('.pk-name').textContent=R.title||('A pocket for '+R.to);
  q('.pk-seam').innerHTML=R.steps.map(()=>'<li></li>').join('');
  q('.pk-paper h2').textContent=R.note.title;
  const body=q('.pk-body');
  R.note.body.split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{ const p=document.createElement('p'); p.textContent=line; body.appendChild(p); });
  const sig=q('.pk-sig'); sig.textContent=R.note.sign; sig.hidden=!R.note.sign;
  if(R.photo){ const im=q('.pk-photo'); im.src=R.photo; im.hidden=false; }
  const world=makeWorld(worldEl,WD,u,seeded(7));
  if(R.art){
    const url=v=>'url('+JSON.stringify(v)+')';
    const art=document.createElement('div'); art.className='pk-art';
    art.innerHTML=`<div class="pk-afill"></div><div class="pk-aimg"></div><div class="pk-arev"></div><div class="pk-adim"></div><svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="pk-rv">${motesSvg(seeded(11),[WD.catch,'#ffffff'],22)}</g></svg>`;
    art.querySelector('.pk-afill').style.backgroundImage=url(R.art.bg);
    art.querySelector('.pk-aimg').style.backgroundImage=url(R.art.bg);
    const rv=art.querySelector('.pk-arev'); if(R.art.reveal) rv.style.backgroundImage=url(R.art.reveal); else rv.remove();
    worldEl.appendChild(art);
    const wb=document.createElement('div'); wb.className='pk-wbgimg'; wb.style.backgroundImage=url(R.art.bg);
    wrapEl.classList.add('pk-wart'); wrapEl.prepend(wb);
  }

  function audio(){
    if(ac) return;
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)();
      const g=ac.createGain(), lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=600; g.gain.value=0;
      [130.81,196,261.63].forEach((f,i)=>{ const o=ac.createOscillator(); o.type=i?'sine':'triangle'; o.frequency.value=f; o.detune.value=(i-1)*5; o.connect(lp); o.start(); });
      lp.connect(g); g.connect(ac.destination); pad=g;
    }catch(e){ ac=null; pad=null; }
  }
  function tone(f,dur,type,vol,at){
    if(!ac||muted||!alive) return;
    dur=dur||.9; vol=vol||.16;
    try{
      const t=ac.currentTime+(at||0), o=ac.createOscillator(), v=ac.createGain();
      o.type=type||'sine'; o.frequency.value=f;
      v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(vol,t+.02); v.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t+dur+.05);
    }catch(e){}
  }
  const chord=fs=>fs.forEach((f,i)=>tone(f,1.8,'triangle',.08,i*.09));
  function syncSound(){ const on=!!ac&&!muted; snd.setAttribute('aria-pressed',String(on)); if(pad) try{ pad.gain.setTargetAtTime(on?.025:0,ac.currentTime,.8); }catch(e){} }
  snd.addEventListener('click',()=>{ if(!ac){ muted=false; audio(); } else muted=!muted; if(ac&&ac.state==='suspended') ac.resume().catch(()=>{}); syncSound(); });
  playEl.addEventListener('pointerdown',()=>{ if(alive&&!ac&&!muted){ audio(); if(ac&&ac.state==='suspended') ac.resume().catch(()=>{}); syncSound(); } },{passive:true});

  const say=t=>{ sayEl.textContent=t||''; };
  const seam=()=>[...root.querySelectorAll('.pk-seam li')];
  function go(i){
    stage=i;
    if(cleanup){ try{ cleanup(); }catch(e){} cleanup=null; }
    stageEl.innerHTML='';
    seam().forEach((li,k)=>li.classList.toggle('on',k<i-1));
    if(i>N){ reveal(); return; }
    world.to((i-1)/N);
    const cfg=R.steps[i-1], box=document.createElement('div'); box.className='pk-step'; stageEl.appendChild(box);
    let finished=false;
    const api={ stage:box, say, tone, chord, notes:NOTES, world:WD, rm, T,
      done(msg,wait){
        if(finished||!alive||stage!==i) return;
        finished=true; if(msg) say(msg);
        world.to(i/N,2200);
        const li=seam()[i-1]; if(li) li.classList.add('on');
        T(()=>{ if(stage===i) go(i+1); },wait==null?1700:wait);
      } };
    try{ cleanup=STEPS[cfg.type].run(api,cfg)||null; }catch(e){ say('This task could not start. Moving on.'); T(()=>{ if(stage===i) go(i+1); },1500); }
  }
  function showNote(){ note.hidden=false; void note.offsetWidth; note.classList.add('up'); }
  function reveal(){
    say(''); worldEl.classList.add('pk-reveal'); playEl.classList.add('pk-fade'); world.to(1,2400);
    chord([523.25,659.25,783.99,1046.5]);
    T(()=>{ playEl.hidden=true; showNote(); },rm?300:3200);
  }
  q('.pk-again').addEventListener('click',()=>{ note.classList.remove('up'); note.hidden=true; back.hidden=true; worldEl.classList.remove('pk-reveal'); playEl.hidden=false; playEl.classList.remove('pk-fade'); go(1); });
  q('.pk-look').addEventListener('click',()=>{ note.classList.remove('up'); back.hidden=false; T(()=>{ if(!note.classList.contains('up')) note.hidden=true; },1400); });
  back.addEventListener('click',()=>{ back.hidden=true; showNote(); });
  function open(){
    if(opening||!alive) return; opening=true;
    if(!muted){ audio(); if(ac&&ac.state==='suspended') ac.resume().catch(()=>{}); }
    syncSound(); chord([392,523.25,783.99]);
    root.classList.add('pk-opening');
    T(()=>{ wrapEl.hidden=true; playEl.hidden=false; go(1); },rm?60:1300);
  }
  q('.pk-open').addEventListener('click',open);
  q('.pk-wsvg').addEventListener('click',open);
  const start=Math.min(N+1,Math.max(0,(opts.start|0)));
  if(start>0){ opening=true; root.classList.add('pk-opening'); wrapEl.hidden=true; playEl.hidden=false; if(start>N) world.to(1,10); go(start); }
  return {
    get stage(){ return stage; },
    open,
    destroy(){
      alive=false; timers.forEach(clearTimeout); timers=[];
      if(cleanup){ try{ cleanup(); }catch(e){} cleanup=null; }
      world.destroy();
      if(ac){ try{ ac.close(); }catch(e){} ac=null; }
      root.innerHTML=''; root.classList.remove('pk-root','pk-opening');
    }
  };
}

window.Pockets={
  version:'1.1', play, normalize, VESSELS:Object.keys(VES),
  WORLDS:Object.fromEntries(Object.entries(WORLDS).map(([k,w])=>[k,{name:w.name,blurb:w.blurb,stops:w.stops}])),
  WRAPS:Object.fromEntries(Object.entries(WRAPS).map(([k,w])=>[k,{name:w.name,intro:w.intro,cta:w.cta,svg:w.svg}])),
  STEPS:Object.fromEntries(Object.entries(STEPS).map(([k,s])=>[k,{name:s.name,blurb:s.blurb,fields:s.fields}]))
};
})();
