// node render.js <папка ролика> [out.mp4]          полный рендер
// node render.js <папка ролика> --stills 1,5.5,9 <папка>   отдельные кадры для проверки
const fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process'),{chromium}=require('playwright');
const [dir,...a]=process.argv.slice(2),FPS=30,N=4;
const tm=JSON.parse(fs.readFileSync(path.join(dir,'timing.json')));
(async()=>{
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const open=async()=>{const p=await br.newPage();p.on('console',m=>{if(/ERROR|not compiled|INVALID/.test(m.text()))console.error(m.text().slice(0,900))});p.on('pageerror',e=>{console.error(e);process.exit(1)});await p.goto('file://'+path.resolve(dir,'scene.html'));await p.evaluate(t=>init(t),tm);return p};
  if(a[0]==='--stills'){const p=await open();for(const t of a[1].split(','))fs.writeFileSync(path.join(a[2],`s_${(+t).toFixed(2).padStart(5,'0')}.jpg`),Buffer.from(await p.evaluate(t=>frame(t),+t),'base64'));return br.close()}
  const out=a[0]||path.join(dir,'video.mp4'),total=Math.round(tm.duration*FPS),parts=[];
  await Promise.all([...Array(N)].map(async(_,i)=>{
    const f=`${out}.part${i}.mp4`;parts[i]=f;const p=await open();
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f],{stdio:['pipe','inherit','inherit']});
    const done=new Promise((ok,no)=>ff.on('close',c=>c?no(Error('ffmpeg '+c)):ok()));
    for(let n=Math.floor(total*i/N);n<Math.floor(total*(i+1)/N);n++){const b=Buffer.from(await p.evaluate(t=>frame(t),n/FPS),'base64');if(!ff.stdin.write(b))await new Promise(r=>ff.stdin.once('drain',r))}
    ff.stdin.end();await done}));
  await br.close();
  const list=out+'.txt';fs.writeFileSync(list,parts.map(p=>`file '${path.resolve(p)}'`).join('\n'));
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-i',path.join(dir,'mix.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart',out]);
  [...parts,list].forEach(f=>fs.unlinkSync(f));console.log(out,total,'frames');
})().catch(e=>{console.error(e);process.exit(1)});
