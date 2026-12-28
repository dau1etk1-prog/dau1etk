// Субтитры с подсветкой слов поверх кадра 1080x1920
const Y='#FFC629',cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),back=k=>{k=cl(k);const s=1.5;return 1+(s+1)*Math.pow(k-1,3)+s*Math.pow(k-1,2)};
export function captions(c,T,t,y=1445){
  const F=px=>c.font=`900 ${px}px "Inter Display","Inter"`;
  const L=T.lines.find(l=>t>=l.start-.06&&t<l.end+.24);if(!L)return;
  const words=(L.cap||L.say).split(' ').map(w=>w.split('~')),wt=([a,b])=>(b||a).length+2+(/[.,?!]$/.test(a)?4:0),tot=words.reduce((a,w)=>a+wt(w),0);
  let acc=0;const g=[];let cur=[];
  for(const w of words){const s=L.start+(L.end-L.start)*acc/tot;acc+=wt(w);const o={w:w[0].replace(/_/g,'\u00a0'),s,e:L.start+(L.end-L.start)*acc/tot};
    if(cur.length&&[...cur,o].map(x=>x.w).join(' ').length>18){g.push(cur);cur=[]}cur.push(o);if(/[.,?!]$/.test(o.w)){g.push(cur);cur=[]}}
  if(cur.length)g.push(cur);
  let G=g[0];for(const x of g)if(t>=x[0].s-.04)G=x;
  let px=88;F(px);const sp=()=>c.measureText(' ').width,full=()=>G.reduce((a,x)=>a+c.measureText(x.w).width,0)+sp()*(G.length-1);
  if(full()>880){px*=880/full();F(px)}
  const k=back((t-G[0].s+.04)*8)*.12+.88;c.save();c.translate(540,y);c.scale(k,k);c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
  for(const pass of[0,1]){let x=-full()/2;for(const w of G){if(pass){c.fillStyle=t>=w.s-.03&&t<w.e?Y:'#fff';c.fillText(w.w,x,0)}else{c.strokeStyle='#050A14';c.lineWidth=22;c.strokeText(w.w,x,0)}x+=c.measureText(w.w).width+sp()}}
  c.restore()}
