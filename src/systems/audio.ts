let ctx: AudioContext | undefined;
let muted = false;
export const isMuted = () => muted;
export function toggleSound(){muted=!muted;return muted;}
export function sound(kind:'attack'|'jump'|'hit'|'rune'|'win'){
 if(muted)return;
 try {
  ctx ??= new AudioContext(); if(ctx.state==='suspended') void ctx.resume().catch(()=>{});
  const t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
  const f={attack:190,jump:280,hit:85,rune:660,win:880}[kind];
  o.type=kind==='hit'?'triangle':kind==='attack'?'sawtooth':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(kind==='jump'||kind==='win'?f*1.5:f*.55,t+.18);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.23);
 } catch { /* Audio is optional. */ }
}
