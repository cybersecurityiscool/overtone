'use strict';
/* ---------- helpers ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const uid=()=>Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const mtof=m=>440*Math.pow(2,(m-69)/12);
const db2g=d=>d<=-60?0:Math.pow(10,d/20), g2db=g=>g<=0.001?-60:20*Math.log10(g);
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const noteName=m=>NN[((m%12)+12)%12]+(Math.floor(m/12)-1);
const SCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],mixolydian:[0,2,4,5,7,9,10],'harmonic minor':[0,2,3,5,7,8,11],pentatonic:[0,3,5,7,10],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]};
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const COLORS=['#ff7a59','#f5b94a','#9fd06b','#4cc9a7','#56b8e6','#8a9bf5','#c187ec','#ee7fb2'];
const assets=new Map(); /* id -> {id,name,buf} */
let rev=1;

/* ---------- parameter tables ----------  num: [key,label,min,max,default,unit,curve]  choice: [key,label,[options],default] */
const WAVES=['sine','triangle','sawtooth','square'];
const ADSR=[['a','Attack',.001,4,.005,'s','log'],['d','Decay',.01,4,.3,'s','log'],['s','Sustain',0,1,.7,'%'],['r','Release',.01,6,.25,'s','log']];
const INST={
 synth:{name:'Analog synth',p:[['w1','Osc 1',WAVES,'sawtooth'],['w2','Osc 2',WAVES,'sawtooth'],['o2','Osc 2 pitch',-24,24,0,'st','int'],['mix','Osc mix',0,1,.5,'%'],['det','Detune',0,50,9,'ct'],['uni','Unison',1,5,1,'','int'],['sub','Sub',0,1,0,'%'],['noise','Noise',0,1,0,'%'],['cut','Cutoff',40,18000,4000,'Hz','log'],['res','Resonance',0,24,2,'dB'],['env','Filter env',0,6,1.5,'oct'],['fd','Filter decay',.02,4,.35,'s','log'],...ADSR,['lr','LFO rate',.05,16,4,'Hz','log'],['lp','LFO to pitch',0,100,0,'ct'],['lf','LFO to filter',0,3,0,'oct'],['vol','Level',0,1.5,.8,'%']]},
 fm:{name:'FM synth',p:[['ra','Ratio',.5,12,2,'x'],['ix','FM amount',0,12,3,'x'],['md','FM decay',.02,6,.6,'s','log'],['ms','FM sustain',0,1,.2,'%'],['ra2','Ratio 2',.5,16,7,'x'],['ix2','FM 2 amount',0,8,0,'x'],...ADSR,['lr','LFO rate',.05,16,5,'Hz','log'],['lp','Vibrato',0,60,0,'ct'],['vol','Level',0,1.5,.8,'%']]},
 pluck:{name:'String model',p:[['dec','Decay',.2,8,3,'s','log'],['tone','Brightness',0,1,.6,'%'],['pos','Pick position',.05,.5,.18,'%'],['r','Release',.02,3,.3,'s','log'],['vol','Level',0,1.5,1,'%']]},
 drum:{name:'Drum machine',p:[['kit','Kit',['Deep 8','Punch 9','Live room','Dusty'],'Punch 9'],['tune','Tune',-12,12,0,'st'],['dec','Decay',.3,2.5,1,'x'],['punch','Punch',0,1,.5,'%'],['tone','Tone',0,1,.6,'%'],['vol','Level',0,1.5,.9,'%']]},
 sampler:{name:'Sampler',p:[['mode','Mode',['pitch','slice','one-shot'],'pitch'],['root','Root note',12,108,60,'note','int'],['sl','Slices',2,64,16,'','int'],['st','Start',0,1,0,'%'],['en','End',0,1,1,'%'],['rev','Direction',['forward','reverse'],'forward'],['loop','Loop',['off','on'],'off'],['tune','Tune',-24,24,0,'st'],['cut','Cutoff',60,20000,20000,'Hz','log'],['res','Resonance',0,24,0,'dB'],...ADSR.map(x=>x[0]=='s'?['s','Sustain',0,1,1,'%']:x),['vol','Level',0,2,1,'%']]}
};
const SYNC=['1/32','1/16','1/8T','1/8','1/8D','1/4','1/4D','1/2'],SYNCB=[.125,.25,1/3,.5,.75,1,1.5,2];
const FX={
 eq:{name:'Channel EQ',p:[['hp','Low cut',20,1000,20,'Hz','log'],['lf','Low freq',40,500,100,'Hz','log'],['lg','Low gain',-18,18,0,'dB'],['mf','Mid 1 freq',100,3000,500,'Hz','log'],['mg','Mid 1 gain',-18,18,0,'dB'],['mq','Mid 1 Q',.3,8,1,''],['nf','Mid 2 freq',800,10000,3000,'Hz','log'],['ng','Mid 2 gain',-18,18,0,'dB'],['nq','Mid 2 Q',.3,8,1,''],['hf','High freq',2000,16000,9000,'Hz','log'],['hg','High gain',-18,18,0,'dB'],['lpf','High cut',1000,20000,20000,'Hz','log']]},
 comp:{name:'Compressor',p:[['th','Threshold',-60,0,-20,'dB'],['ra','Ratio',1,20,4,':1'],['at','Attack',.001,.2,.01,'s','log'],['re','Release',.02,1,.18,'s','log'],['kn','Knee',0,30,8,'dB'],['mk','Make-up',-12,18,0,'dB'],['mix','Mix',0,1,1,'%']]},
 dist:{name:'Distortion',p:[['type','Type',['Tube','Hard clip','Fold'],'Tube'],['dr','Drive',0,40,12,'dB'],['tone','Tone',300,16000,7000,'Hz','log'],['out','Output',-24,12,-6,'dB'],['mix','Mix',0,1,1,'%']]},
 crush:{name:'Bitcrusher',p:[['bits','Bits',2,14,8,'','int'],['tone','Tone',300,20000,9000,'Hz','log'],['mix','Mix',0,1,1,'%']]},
 filter:{name:'Auto filter',p:[['type','Type',['lowpass','highpass','bandpass'],'lowpass'],['f','Cutoff',40,18000,1800,'Hz','log'],['q','Resonance',0,24,6,'dB'],['lr','LFO rate',.03,12,.3,'Hz','log'],['ld','LFO depth',0,4,0,'oct']]},
 chorus:{name:'Chorus',p:[['ra','Rate',.05,8,.7,'Hz','log'],['de','Depth',0,1,.5,'%'],['mix','Mix',0,1,.5,'%']]},
 phaser:{name:'Phaser',p:[['ra','Rate',.03,8,.35,'Hz','log'],['de','Depth',0,1,.7,'%'],['fb','Feedback',0,.85,.4,'%'],['mix','Mix',0,1,.5,'%']]},
 trem:{name:'Tremolo and pan',p:[['mode','Mode',['Tremolo','Auto pan'],'Tremolo'],['t','Rate',SYNC,'1/8'],['de','Depth',0,1,.6,'%']]},
 delay:{name:'Tape delay',p:[['t','Time',SYNC,'1/8D'],['fb','Feedback',0,.92,.4,'%'],['tone','Tone',300,16000,4500,'Hz','log'],['wd','Width',0,1,.7,'%'],['mix','Mix',0,1,.3,'%']]},
 reverb:{name:'Space reverb',p:[['size','Size',.2,8,2.2,'s','log'],['pre','Pre-delay',0,.15,.015,'s'],['tone','Tone',800,16000,6500,'Hz','log'],['mix','Mix',0,1,.3,'%']]},
 width:{name:'Stereo width',p:[['w','Width',0,2,1.3,'%']]},
 gain:{name:'Gain',p:[['g','Gain',-30,24,0,'dB']]}
};
const defs=spec=>{const o={};for(const s of spec.p)o[s[0]]=Array.isArray(s[2])?s[3]:s[4];return o};
const mkInst=(type,p={})=>({type,p:{...defs(INST[type]),...p}});
const mkFx=(type,p={})=>({type,on:true,p:{...defs(FX[type]),...p}});

/* ---------- presets ---------- */
const PRESETS=[
 ['Keys','Warm electric piano',mkInst('fm',{ra:1,ix:1.6,md:.9,ms:.15,ra2:14,ix2:.35,a:.003,d:1.8,s:.25,r:.35,vol:.75}),[mkFx('chorus',{mix:.3})]],
 ['Keys','Glass bells',mkInst('fm',{ra:3.5,ix:3,md:1.6,ms:0,ra2:7,ix2:.6,a:.002,d:2.6,s:0,r:1.6,vol:.55}),[mkFx('reverb',{mix:.25})]],
 ['Keys','Drawbar organ',mkInst('synth',{w1:'sine',w2:'sine',o2:12,mix:.45,det:3,sub:.5,cut:9000,env:0,a:.006,s:1,r:.08,lr:6.2,lp:7,vol:.7}),[mkFx('trem',{de:.2})]],
 ['Keys','Toy music box',mkInst('fm',{ra:4,ix:1.2,md:.3,ms:0,a:.001,d:.9,s:0,r:.8,vol:.7}),[]],
 ['Bass','Round sub',mkInst('synth',{w1:'sine',w2:'triangle',mix:.3,det:0,sub:.6,cut:900,env:.8,s:.9,r:.09}),[]],
 ['Bass','Acid line',mkInst('synth',{w1:'sawtooth',w2:'square',mix:.2,det:4,cut:320,res:17,env:3.4,fd:.22,s:.6,r:.06,vol:.7}),[mkFx('dist',{dr:9,out:-7})]],
 ['Bass','Rubber funk',mkInst('synth',{w1:'square',w2:'sawtooth',mix:.4,det:6,sub:.4,cut:480,res:8,env:2.6,fd:.16,d:.3,s:.55,r:.07}),[mkFx('comp')]],
 ['Bass','Growl',mkInst('fm',{ra:1,ix:4.5,md:.4,ms:.5,ra2:2,ix2:1.5,a:.004,d:.4,s:.8,r:.08,vol:.7}),[mkFx('dist',{dr:8,out:-6})]],
 ['Bass','Fingered bass',mkInst('pluck',{dec:3,tone:.28,pos:.3,r:.1,vol:1.1}),[mkFx('comp')]],
 ['Pads','Slow dawn',mkInst('synth',{det:16,uni:3,cut:1500,res:1,env:.7,fd:2,a:.9,d:1,s:.8,r:1.8,lr:.2,lf:.4,vol:.5}),[mkFx('chorus'),mkFx('reverb',{size:4,mix:.35})]],
 ['Pads','Choir haze',mkInst('synth',{w1:'triangle',w2:'sawtooth',o2:12,mix:.28,det:14,uni:3,noise:.04,cut:2200,env:.3,a:.6,s:.9,r:1.4,lr:5,lp:6,vol:.6}),[mkFx('reverb',{size:5,mix:.4})]],
 ['Pads','String section',mkInst('synth',{det:18,uni:4,cut:3400,res:0,env:.2,a:.22,s:.9,r:.6,lr:5.4,lp:5,vol:.45}),[mkFx('reverb',{size:2.6,mix:.25})]],
 ['Leads','Wide supersaw',mkInst('synth',{det:24,uni:5,cut:7500,res:1,env:.8,s:.8,r:.25,vol:.5}),[mkFx('delay',{mix:.18}),mkFx('reverb',{mix:.18})]],
 ['Leads','Mono whistle',mkInst('synth',{w1:'sine',w2:'triangle',o2:12,mix:.15,det:2,cut:6000,env:0,a:.03,s:.95,r:.18,lr:5.5,lp:16,vol:.8}),[mkFx('delay',{mix:.22})]],
 ['Leads','Chip square',mkInst('synth',{w1:'square',w2:'square',o2:12,mix:.12,det:0,cut:12000,env:0,a:.001,d:.12,s:.6,r:.04,vol:.5}),[mkFx('crush',{bits:7,mix:.5})]],
 ['Plucks','Nylon string',mkInst('pluck',{dec:3.5,tone:.42,pos:.25,r:.4}),[mkFx('reverb',{size:1.4,mix:.16})]],
 ['Plucks','Steel string',mkInst('pluck',{dec:4.5,tone:.85,pos:.13,r:.4}),[mkFx('chorus',{mix:.2})]],
 ['Plucks','Short saw pluck',mkInst('synth',{det:12,uni:2,cut:700,res:5,env:3.2,fd:.16,a:.002,d:.3,s:0,r:.2,vol:.75}),[mkFx('delay',{mix:.25})]],
 ['Plucks','Kalimba',mkInst('fm',{ra:5.4,ix:.9,md:.08,ms:0,a:.001,d:.7,s:0,r:.5,vol:.9}),[]],
 ['Drums','Deep 8 kit',mkInst('drum',{kit:'Deep 8',dec:1.3}),[]],
 ['Drums','Punch 9 kit',mkInst('drum',{kit:'Punch 9'}),[mkFx('comp',{th:-16,ra:3,at:.02})]],
 ['Drums','Live room kit',mkInst('drum',{kit:'Live room'}),[mkFx('reverb',{size:.7,mix:.14})]],
 ['Drums','Dusty kit',mkInst('drum',{kit:'Dusty',dec:.8,tone:.35}),[mkFx('crush',{bits:9,mix:.4})]],
].map(([cat,name,inst,fx])=>({cat,name,inst,fx}));
const preset=n=>clone(PRESETS.find(p=>p.name==n));

/* ---------- DSP building blocks ---------- */
const shared=new WeakMap();
function sh(ctx){let s=shared.get(ctx);if(!s){s={pluck:new Map(),rev:new Map()};shared.set(ctx,s);
  const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0),r=rng(77);for(let i=0;i<d.length;i++)d[i]=r()*2-1;s.noise=n}return s}
const G=(ctx,v=1)=>{const g=ctx.createGain();g.gain.value=v;return g};
function BQ(ctx,type,f,q=0,g=0){const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=clamp(f,10,ctx.sampleRate*.49);b.Q.value=q;b.gain.value=g;return b}
const glide=(ctx,p,v)=>{if(ctx instanceof OfflineAudioContext)p.value=v;else p.setTargetAtTime(v,ctx.currentTime,.015)};
function irBuffer(ctx,size,tone){const k=size.toFixed(2)+'|'+Math.round(tone),c=sh(ctx).rev;if(c.has(k))return c.get(k);
  if(c.size>24)c.clear();
  const sr=ctx.sampleRate,n=Math.max(256,Math.floor(sr*size)),b=ctx.createBuffer(2,n,sr),r=rng(9);let e=0;
  for(let c2=0;c2<2;c2++){const d=b.getChannelData(c2);let lp=0;
    for(let i=0;i<n;i++){const t=i/n,co=1-Math.exp(-2*Math.PI*lerp(tone,tone*.25,t)/sr);lp+=co*((r()*2-1)-lp);
      const at=i<sr*.004?i/(sr*.004):1;d[i]=lp*at*Math.pow(10,-3*t);e+=d[i]*d[i]}}
  const g=1/Math.sqrt(e/2||1);for(let c2=0;c2<2;c2++){const d=b.getChannelData(c2);for(let i=0;i<n;i++)d[i]*=g}
  c.set(k,b);return b}
function curve(f){const n=4097,c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=f(i/(n-1)*2-1);return c}

/* each effect: {in,out,set(p,bpm),stop()} */
function wetDry(ctx){const i=G(ctx),o=G(ctx),dry=G(ctx),wet=G(ctx);i.connect(dry);dry.connect(o);wet.connect(o);
  return{i,o,wet,mix(m){glide(ctx,dry.gain,m<=.5?1:2-2*m);glide(ctx,wet.gain,m<=.5?2*m:1)},blend(m){glide(ctx,dry.gain,1-m);glide(ctx,wet.gain,m)}}}
function buildFx(ctx,type){
  const osc=(f,t='sine')=>{const o=ctx.createOscillator();o.type=t;o.frequency.value=f;o.start();return o};
  switch(type){
  case'eq':{const f=[BQ(ctx,'highpass',20,.7),BQ(ctx,'lowshelf',100),BQ(ctx,'peaking',500,1),BQ(ctx,'peaking',3000,1),BQ(ctx,'highshelf',9000),BQ(ctx,'lowpass',20000,.7)];
    f.reduce((a,b)=>(a.connect(b),b));return{in:f[0],out:f[5],f,set(p){const F=[p.hp,p.lf,p.mf,p.nf,p.hf,p.lpf],g=[0,p.lg,p.mg,p.ng,p.hg,0];
      f.forEach((x,i)=>{glide(ctx,x.frequency,Math.min(F[i],ctx.sampleRate*.49));glide(ctx,x.gain,g[i])});glide(ctx,f[2].Q,p.mq);glide(ctx,f[3].Q,p.nq)},stop(){}}}
  case'comp':{const w=wetDry(ctx),c=ctx.createDynamicsCompressor(),m=G(ctx);w.i.connect(c);c.connect(m);m.connect(w.wet);
    return{in:w.i,out:w.o,comp:c,set(p){glide(ctx,c.threshold,p.th);glide(ctx,c.ratio,p.ra);glide(ctx,c.attack,p.at);glide(ctx,c.release,p.re);glide(ctx,c.knee,p.kn);glide(ctx,m.gain,db2g(p.mk));w.blend(p.mix)},stop(){}}}
  case'dist':{const w=wetDry(ctx),d=G(ctx),s=ctx.createWaveShaper(),l=BQ(ctx,'lowpass',7000),o=G(ctx),dc=BQ(ctx,'highpass',12);let cur='';s.oversample='4x';w.i.connect(d);d.connect(s);s.connect(dc);dc.connect(l);l.connect(o);o.connect(w.wet);
    return{in:w.i,out:w.o,set(p){if(cur!=p.type){cur=p.type;s.curve=curve(cur=='Tube'?x=>Math.tanh(x*3+.25)-Math.tanh(.25):cur=='Hard clip'?x=>clamp(x*3,-.8,.8):x=>Math.sin(x*Math.PI*2.5)*.85)}
      glide(ctx,d.gain,db2g(p.dr)/3);glide(ctx,l.frequency,p.tone);glide(ctx,o.gain,db2g(p.out));w.blend(p.mix)},stop(){}}}
  case'crush':{const w=wetDry(ctx),s=ctx.createWaveShaper(),l=BQ(ctx,'lowpass',9000);let cur=0;w.i.connect(s);s.connect(l);l.connect(w.wet);
    return{in:w.i,out:w.o,set(p){if(cur!=p.bits){cur=p.bits;const q=Math.pow(2,cur-1);const n=65537,c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=Math.round((i/(n-1)*2-1)*q)/q;s.curve=c}glide(ctx,l.frequency,Math.min(p.tone,ctx.sampleRate*.49));w.blend(p.mix)},stop(){}}}
  case'filter':{const f=BQ(ctx,'lowpass',1800,6),o=osc(.3),d=G(ctx,0);o.connect(d);d.connect(f.detune);
    return{in:f,out:f,set(p){if(f.type!=p.type)f.type=p.type;glide(ctx,f.frequency,p.f);glide(ctx,f.Q,p.type=='bandpass'?p.q/3+.3:p.q);glide(ctx,o.frequency,p.lr);glide(ctx,d.gain,p.ld*600)},stop(){o.stop()}}}
  case'chorus':{const w=wetDry(ctx),m=ctx.createChannelMerger(2),o=osc(.7),ds=[.013,.019].map((t,i)=>{const d=ctx.createDelay(.1),g=G(ctx,0);d.delayTime.value=t;w.i.connect(d);d.connect(m,0,i);o.connect(g);g.connect(d.delayTime);return g});m.connect(w.wet);
    return{in:w.i,out:w.o,set(p){glide(ctx,o.frequency,p.ra);ds.forEach((g,i)=>glide(ctx,g.gain,p.de*.006*(i?-1:1)));w.mix(p.mix)},stop(){o.stop()}}}
  case'phaser':{const w=wetDry(ctx),o=osc(.35),d=G(ctx,0),fb=G(ctx,0),dl=ctx.createDelay(.05),st=[350,600,1000,1700].map(f=>BQ(ctx,'allpass',f,.6));dl.delayTime.value=.003;o.connect(d);st.forEach(s=>d.connect(s.detune));w.i.connect(st[0]);st.reduce((a,b)=>(a.connect(b),b));st[3].connect(w.wet);st[3].connect(fb);fb.connect(dl);dl.connect(st[0]);
    return{in:w.i,out:w.o,set(p){glide(ctx,o.frequency,p.ra);glide(ctx,d.gain,p.de*1800);glide(ctx,fb.gain,p.fb);w.blend(p.mix)},stop(){o.stop()}}}
  case'trem':{const a=G(ctx),pn=ctx.createStereoPanner(),o=osc(4),ga=G(ctx,0),gp=G(ctx,0);a.connect(pn);o.connect(ga);ga.connect(a.gain);o.connect(gp);gp.connect(pn.pan);
    return{in:a,out:pn,set(p,bpm){glide(ctx,o.frequency,bpm/60/SYNCB[SYNC.indexOf(p.t)]);const T=p.mode=='Tremolo';glide(ctx,a.gain,T?1-p.de/2:1);glide(ctx,ga.gain,T?p.de/2:0);glide(ctx,gp.gain,T?0:p.de)},stop(){o.stop()}}}
  case'delay':{const w=wetDry(ctx),mono=G(ctx),l=ctx.createDelay(4),r=ctx.createDelay(4),lp=BQ(ctx,'lowpass',4500),hp=BQ(ctx,'highpass',90),fb=G(ctx,.4),pl=ctx.createStereoPanner(),pr=ctx.createStereoPanner();
    mono.channelCount=1;mono.channelCountMode='explicit';w.i.connect(mono);mono.connect(l);l.connect(pl);l.connect(r);r.connect(pr);r.connect(lp);lp.connect(hp);hp.connect(fb);fb.connect(l);pl.connect(w.wet);pr.connect(w.wet);
    return{in:w.i,out:w.o,set(p,bpm){const t=Math.min(3.9,SYNCB[SYNC.indexOf(p.t)]*60/bpm);glide(ctx,l.delayTime,t);glide(ctx,r.delayTime,t);glide(ctx,fb.gain,p.fb);glide(ctx,lp.frequency,p.tone);glide(ctx,pl.pan,-p.wd);glide(ctx,pr.pan,p.wd);w.mix(p.mix)},stop(){}}}
  case'reverb':{const w=wetDry(ctx),pd=ctx.createDelay(.3),c=ctx.createConvolver();c.normalize=false;let cur='',tm=0;w.i.connect(pd);pd.connect(c);c.connect(w.wet);
    return{in:w.i,out:w.o,set(p){const k=p.size.toFixed(2)+'|'+Math.round(p.tone);if(k!=cur){const go=()=>{c.buffer=irBuffer(ctx,p.size,p.tone)};if(!cur)go();else{clearTimeout(tm);tm=setTimeout(go,120)}cur=k}glide(ctx,pd.delayTime,p.pre);w.mix(p.mix)},stop(){}}}
  case'width':{const i=G(ctx),s=ctx.createChannelSplitter(2),m=ctx.createChannelMerger(2),g=[G(ctx),G(ctx),G(ctx),G(ctx)];i.channelCount=2;i.channelCountMode='explicit';i.connect(s);s.connect(g[0],0);s.connect(g[1],1);s.connect(g[2],0);s.connect(g[3],1);g[0].connect(m,0,0);g[1].connect(m,0,0);g[2].connect(m,0,1);g[3].connect(m,0,1);
    return{in:i,out:m,set(p){const a=(1+p.w)/2,b=(1-p.w)/2;glide(ctx,g[0].gain,a);glide(ctx,g[3].gain,a);glide(ctx,g[1].gain,b);glide(ctx,g[2].gain,b)},stop(){}}}
  default:{const g=G(ctx);return{in:g,out:g,set(p){glide(ctx,g.gain,db2g(p.g)||0)},stop(){}}}
  }}

/* ---------- voices ----------  returns {stop(t),end} ; dur==null means held until stop() */
function envGain(ctx,p,peak,t,dur){const g=G(ctx,0),a=p.a,rel=p.r;g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(peak,t,Math.max(.0008,a/4));
  if(dur==null||dur>a)g.gain.setTargetAtTime(peak*p.s,t+a,Math.max(.004,p.d/3));
  if(dur!=null)g.gain.setTargetAtTime(0,t+dur,Math.max(.004,rel/4));return g}
function voiceWrap(ctx,g,srcs,p,t,dur,out,onend){
  const tail=(p.r||.1)*1.8+.05,v={end:dur==null?Infinity:t+dur+tail,done:false,t};
  const stopAll=at=>{for(const s of srcs)try{s.stop(at)}catch(e){}};
  if(dur!=null)stopAll(v.end);
  v.stop=(at,fast)=>{if(v.done)return;at=Math.max(at,ctx.currentTime);const rr=fast?.012:Math.max(.004,(p.r||.1)/4);
    if(at<=v.t){g.gain.cancelScheduledValues(0);g.gain.value=0;g.gain.setValueAtTime(0,at)}else{g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,rr)}
    v.end=Math.min(v.end,at+rr*7+.02);stopAll(v.end)};
  srcs[0].onended=()=>{v.done=true;try{out.disconnect()}catch(e){}if(onend)onend(v)};
  return v}
function finish(ctx,node,dest,x){ if(x&&x.pan){const s=ctx.createStereoPanner();s.pan.value=clamp(x.pan,-1,1);node.connect(s);s.connect(dest);return s}node.connect(dest);return node}

function pluckBuf(ctx,m,p){const k=[m,p.dec.toFixed(2),p.tone.toFixed(2),p.pos.toFixed(2)].join(),c=sh(ctx).pluck;if(c.has(k))return c.get(k);if(c.size>160)c.clear();
  const sr=ctx.sampleRate,f=mtof(m),per=sr/f,st=lerp(.5,.02,p.tone),damp=Math.pow(10,-3/(f*p.dec)),dl=per-st, N=Math.floor(dl),fr=dl-N,n=Math.floor(sr*Math.min(p.dec*1.15,9)),b=ctx.createBuffer(1,n,sr),o=b.getChannelData(0),r=rng(m*31+7);
  /* noise burst, pick comb, then a tuned string loop: one-zero damping + linear interpolation */
  const L=N+3,ex=new Float32Array(L);let lp=0;for(let i=0;i<L;i++){lp+=lerp(.25,1,p.tone)*((r()*2-1)-lp);ex[i]=lp}
  const pk=Math.max(1,Math.floor(L*p.pos)),e2=ex.map((v,i)=>v-ex[(i+L-pk)%L]);let mean=0;for(const v of e2)mean+=v/L;
  let y1=0;for(let i=0;i<n;i++){const x=i<L?e2[i]-mean:0,a=i-N>=0?o[i-N]:0,b2=i-N-1>=0?o[i-N-1]:0,d=a*(1-fr)+b2*fr,y=(1-st)*d+st*y1;y1=d;o[i]=x+damp*y}
  let mx=0;for(let i=0;i<Math.min(n,sr);i++)mx=Math.max(mx,Math.abs(o[i]));for(let i=0;i<n;i++)o[i]*=.8/(mx||1);
  const fd=Math.min(n,Math.floor(sr*.05));for(let i=0;i<fd;i++)o[n-1-i]*=i/fd;c.set(k,b);return b}

function pitchSlide(ctx,srcs,t,dur,x){if(x&&x.sl&&dur)for(const s of srcs)if(s.detune){s.detune.setValueAtTime(s.detune.value,t);s.detune.linearRampToValueAtTime(s.detune.value+x.sl*100,t+Math.min(dur,x.sd||dur))}}

function playVoice(ctx,dest,inst,note,vel,t,dur,x,onend){
  const p=inst.p,vg=vel*vel*.75+.25*vel;x=x||null;
  if(inst.type=='drum')return drumHit(ctx,dest,p,note,vg,t,x,onend);
  if(inst.type=='sampler')return sampleVoice(ctx,dest,inst,note,vg,t,dur,x,onend);
  const f=mtof(note),srcs=[];
  if(inst.type=='pluck'){const s=ctx.createBufferSource(),g=G(ctx,vg*p.vol*.7);s.buffer=pluckBuf(ctx,clamp(Math.round(note),12,120),p);
    if(dur!=null)g.gain.setValueAtTime(vg*p.vol*.7,t);if(dur!=null)g.gain.setTargetAtTime(0,t+dur,Math.max(.01,p.r/4));
    let n=g;if(x&&x.cut!=null){const l=BQ(ctx,'lowpass',80*Math.pow(220,x.cut));g.connect(l);n=l}
    const o=finish(ctx,n,dest,x);s.connect(g);s.start(t);pitchSlide(ctx,[s],t,dur,x);return voiceWrap(ctx,g,[s],p,t,dur,o,onend)}
  if(inst.type=='fm'){const c=ctx.createOscillator(),g=envGain(ctx,p,vg*p.vol*.32,t,dur);c.frequency.value=f;c.connect(g);srcs.push(c);
    for(const [ra,ix] of[[p.ra,p.ix],[p.ra2,p.ix2]])if(ix>0.001){const m=ctx.createOscillator(),mg=G(ctx,0),pk=f*ra*ix*(.4+.6*vel);m.frequency.value=f*ra;mg.gain.setValueAtTime(pk,t);mg.gain.setTargetAtTime(pk*p.ms,t,p.md/3);m.connect(mg);mg.connect(c.frequency);srcs.push(m)}
    if(p.lp>0){const l=ctx.createOscillator(),lg=G(ctx,p.lp);l.frequency.value=p.lr;l.connect(lg);srcs.forEach(s=>lg.connect(s.detune));srcs.push(l)}
    let n=g;if(x&&x.cut!=null){const l=BQ(ctx,'lowpass',80*Math.pow(220,x.cut));g.connect(l);n=l}
    const o=finish(ctx,n,dest,x);srcs.forEach(s=>s.start(t));pitchSlide(ctx,srcs.slice(0,1),t,dur,x);return voiceWrap(ctx,g,srcs,p,t,dur,o,onend)}
  /* analog synth */
  const g=envGain(ctx,p,vg*p.vol*.3,t,dur),fl=BQ(ctx,'lowpass',p.cut,p.res),base=x&&x.cut!=null?80*Math.pow(220,x.cut):p.cut*Math.pow(2,(note-60)/12*.3),nyq=ctx.sampleRate*.45;
  const lo=clamp(base,30,nyq),hi=clamp(base*Math.pow(2,p.env*(.35+.65*vel)),30,nyq);fl.frequency.setValueAtTime(hi,t);fl.frequency.setTargetAtTime(lo,t+.002,p.fd/3);fl.connect(g);
  const U=Math.round(p.uni),un=1/Math.sqrt(U);
  for(let i=0;i<U;i++){const sp=U>1?(i/(U-1)*2-1):0;for(const [w,st,lv,dt] of[[p.w1,0,1-p.mix,sp*p.det-(U==1?p.det/2:0)],[p.w2,p.o2,p.mix,sp*p.det*.83+(U==1?p.det/2:0)]]){if(lv<.005)continue;
    const o=ctx.createOscillator(),og=G(ctx,lv*un*(w=='square'?.7:w=='sawtooth'?.8:1.1));o.type=w;o.frequency.value=f*Math.pow(2,st/12);o.detune.value=dt;o.connect(og);
    if(U>1&&sp){const pn=ctx.createStereoPanner();pn.pan.value=sp*.7;og.connect(pn);pn.connect(fl)}else og.connect(fl);srcs.push(o)}}
  if(p.sub>.005){const o=ctx.createOscillator(),og=G(ctx,p.sub);o.frequency.value=f/2;o.connect(og);og.connect(fl);srcs.push(o)}
  const pitched=srcs.slice();
  if(p.noise>.005){const n=ctx.createBufferSource(),ng=G(ctx,p.noise*.5);n.buffer=sh(ctx).noise;n.loop=true;n.connect(ng);ng.connect(fl);srcs.push(n)}
  if(p.lp>0||p.lf>0){const l=ctx.createOscillator();l.frequency.value=p.lr;if(p.lp>0){const a=G(ctx,p.lp);l.connect(a);pitched.forEach(s=>a.connect(s.detune))}if(p.lf>0){const a=G(ctx,p.lf*600);l.connect(a);a.connect(fl.detune)}srcs.push(l)}
  const o=finish(ctx,g,dest,x);srcs.forEach(s=>s.start(t));pitchSlide(ctx,pitched,t,dur,x);
  return voiceWrap(ctx,g,srcs,p,t,dur,o,onend)}

const revCache=new WeakMap();
function revBuf(ctx,b){if(revCache.has(b))return revCache.get(b);const o=ctx.createBuffer(b.numberOfChannels,b.length,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)o.getChannelData(c).set(Float32Array.from(b.getChannelData(c)).reverse());revCache.set(b,o);return o}
function sampleVoice(ctx,dest,inst,note,vg,t,dur,x,onend){
  const p=inst.p,as=assets.get(inst.asset);if(!as)return null;
  const D=as.buf.duration,R=p.rev=='reverse',b=R?revBuf(ctx,as.buf):as.buf;let a=Math.min(p.st,p.en)*D,e=Math.max(p.st,p.en)*D,rate=Math.pow(2,p.tune/12);
  if(p.mode=='slice'){const n=Math.round(p.sl),i=(((note-36)%n)+n)%n,w=(e-a)/n;a+=i*w;e=a+w}else if(p.mode=='pitch')rate*=Math.pow(2,(note-p.root)/12);
  if(x&&x.st)a=lerp(a,e,clamp(x.st,0,.98));if(e-a<.002)return null;if(R)[a,e]=[D-e,D-a];
  const s=ctx.createBufferSource(),len=(e-a)/rate,lp=p.loop=='on';s.buffer=b;s.playbackRate.value=rate;
  let d2=dur;if(p.mode=='one-shot'||p.mode=='slice'&&dur==null)d2=len;if(!lp&&d2!=null)d2=Math.min(d2,len);
  if(lp){s.loop=true;s.loopStart=a;s.loopEnd=e}
  const g=envGain(ctx,p,vg*p.vol*.9,t,d2);let n=s;
  const cf=x&&x.cut!=null?80*Math.pow(220,x.cut):p.cut;if(cf<19500||p.res>.1){n=BQ(ctx,'lowpass',cf,p.res);s.connect(n)}
  n.connect(g);const o=finish(ctx,g,dest,x);if(lp)s.start(t,a);else s.start(t,a,e-a);pitchSlide(ctx,[s],t,d2,x);
  return voiceWrap(ctx,g,[s],p,t,d2,o,onend)}

const KIT=[[36,'Kick'],[38,'Snare'],[39,'Clap'],[37,'Rim'],[42,'Closed hat'],[46,'Open hat'],[44,'Pedal hat'],[41,'Low tom'],[45,'Mid tom'],[48,'High tom'],[49,'Crash'],[51,'Ride'],[56,'Cowbell'],[70,'Shaker'],[54,'Tambourine'],[75,'Clave']];
const KITN=Object.fromEntries(KIT);
function drumHit(ctx,dest,p,note,v,t,x,onend){
  if(!KITN[note]){const near=[36,38,42,46,45,37,39,49,51,56,70,48];note=near[((note%12)+12)%12]}
  const k=p.kit,tn=Math.pow(2,p.tune/12),D=p.dec,out=G(ctx,v*p.vol*1.05),srcs=[],N=sh(ctx).noise;let len=.3;
  const osc=(type,f0,f1,sw,amp,dec,at=0)=>{const o=ctx.createOscillator(),g=G(ctx,0),T=t+at;o.type=type;o.frequency.setValueAtTime(f0*tn,T);if(f1!=f0)o.frequency.setTargetAtTime(f1*tn,T,sw);g.gain.setValueAtTime(0,t);g.gain.setValueAtTime(amp,T);g.gain.setTargetAtTime(0,T+.002,dec*D/4.6);o.connect(g);g.connect(out);o.start(T);srcs.push(o);len=Math.max(len,at+dec*D*1.6)};
  const noise=(ft,f,q,amp,dec,at=0,atk=0)=>{const n=ctx.createBufferSource(),b=BQ(ctx,ft,f*Math.pow(tn,.5),q),g=G(ctx,0),T=t+at;n.buffer=N;n.loop=true;g.gain.setValueAtTime(0,t);if(atk)g.gain.setTargetAtTime(amp,T,atk);else g.gain.setValueAtTime(amp,T);g.gain.setTargetAtTime(0,T+.001+atk*2,dec*D/4.6);n.connect(b);b.connect(g);g.connect(out);n.start(T,(note*.0137+at)%1.5);srcs.push(n);len=Math.max(len,at+dec*D*1.6)};
  const metal=(base,hp,amp,dec)=>{const h=BQ(ctx,'highpass',hp*(.6+p.tone*.7),.6),g=G(ctx,0);g.gain.setValueAtTime(amp,t);g.gain.setTargetAtTime(0,t+.002,dec*D/4.6);h.connect(g);g.connect(out);for(const r of[1,1.342,1.2312,1.6532,1.9523,2.1523]){const o=ctx.createOscillator(),m=G(ctx,.16);o.type='square';o.frequency.value=base*r*tn;o.connect(m);m.connect(h);o.start(t);srcs.push(o)}len=Math.max(len,dec*D*1.6)};
  const d8=k=='Deep 8',lv=k=='Live room',du=k=='Dusty',to=p.tone,pu=p.punch;
  switch(note){
  case 36:d8?osc('sine',120,46,.02+.03*pu,1,1.1):lv?(osc('sine',150,58,.018,.95,.34),noise('lowpass',900,.5,.25,.05)):osc('sine',lerp(190,330,pu),du?56:50,.022,1,du?.3:.42);noise('highpass',1800,.5,.1+.25*pu*to,.018);break;
  case 38:osc('triangle',d8?210:260,d8?165:185,.02,.55,d8?.16:.13);osc('sine',330,280,.02,.22,.09);noise('highpass',lerp(900,2600,to),.6,d8?.4:.55,lv?.26:du?.14:.2);if(lv)noise('bandpass',1900,.8,.25,.34);break;
  case 39:for(const a of[0,.011,.022])noise('bandpass',1300+to*700,1.6,1.1,.03,a);noise('bandpass',1200+to*700,1.2,.9,.24,.031);break;
  case 37:osc('triangle',1750,1650,.01,.5,.035);osc('sine',820,800,.01,.4,.03);noise('bandpass',3000,2,.4,.02);break;
  case 42:metal(320,7200,.62,.055);noise('highpass',8500,.7,.22,.05);break;
  case 44:metal(300,6800,.45,.04);noise('highpass',7000,.7,.2,.03);break;
  case 46:metal(320,6800,.55,.42);noise('highpass',8000,.7,.2,.36);break;
  case 41:osc('sine',130,82,.05,.85,.42);noise('lowpass',700,.5,.12,.04);break;
  case 45:osc('sine',185,118,.05,.8,.36);noise('lowpass',900,.5,.12,.04);break;
  case 48:osc('sine',260,168,.045,.75,.3);noise('lowpass',1200,.5,.12,.04);break;
  case 49:metal(290,4200,.42,1.5);noise('highpass',4800,.5,.32,1.3);break;
  case 51:metal(410,6200,.3,.9);osc('sine',3300,3300,.1,.07,.6);break;
  case 56:osc('square',540,540,1,.2,.22);osc('square',800,800,1,.2,.22);break;
  case 70:noise('bandpass',6200,1.4,.55,.07,0,.008);break;
  case 54:noise('highpass',7800,2,.35,.16);metal(620,8800,.25,.14);break;
  case 75:osc('sine',2450,2450,1,.6,.05);break}
  let n=out;if(x&&x.cut!=null){n=BQ(ctx,'lowpass',80*Math.pow(220,x.cut));out.connect(n)}
  const o=finish(ctx,n,dest,x);let last=srcs[0];srcs.sort((a,b)=>0);
  const v2={t,note,done:false,end:t+len+.03,stop(at){if(v2.done)return;at=Math.max(at,ctx.currentTime);if(at<=t){out.gain.value=0;at=t}else out.gain.setTargetAtTime(0,at,.008);v2.end=Math.min(v2.end,at+.08);for(const s of srcs)try{s.stop(v2.end)}catch(e){}}};
  for(const s of srcs)s.stop(v2.end);srcs[0].onended=()=>{v2.done=true;try{o.disconnect()}catch(e){}if(onend)onend(v2)};return v2}

/* ---------- mixer graph ---------- */
class Rack{
  constructor(ctx,out){this.ctx=ctx;this.chs=new Map();this.sum=G(ctx);this.mvol=G(ctx);this.lim=ctx.createDynamicsCompressor();const L=this.lim;L.threshold.value=-1.5;L.knee.value=0;L.ratio.value=20;L.attack.value=.002;L.release.value=.12;
    this.mfx=[];this.msig=null;this.mvol.connect(L);this.trim=G(ctx,db2g(-.9));L.connect(this.trim);this.an=this.mkAn();this.trim.connect(this.an.i);this.trim.connect(out||ctx.destination);
    this.bus=[0,1].map(()=>({i:G(ctx),o:G(ctx),fx:[],sig:null}));this.bus.forEach(b=>{b.an=this.mkAn();b.o.connect(b.an.i);b.o.connect(this.sum)})}
  mkAn(){if(!(this.ctx instanceof OfflineAudioContext)){const i=G(this.ctx),s=this.ctx.createChannelSplitter(2);i.channelCount=2;i.channelCountMode='explicit';i.connect(s);const a=[0,1].map(c=>{const n=this.ctx.createAnalyser();n.fftSize=1024;n.smoothingTimeConstant=.75;s.connect(n,c);return n});return{i,a,pk:[0,0]}}return{i:G(this.ctx),a:[],pk:[0,0]}}
  chain(obj,inp,out,list,bpm){const sig=list.map(f=>f.type+(f.on?1:0)).join();if(obj.sig!==sig){try{inp.disconnect()}catch(e){}for(const f of obj.fx)if(f){f.stop();try{f.out.disconnect()}catch(e){}}
      obj.fx=list.map(f=>f.on?buildFx(this.ctx,f.type):null);let n=inp;for(const f of obj.fx)if(f){n.connect(f.in);n=f.out}n.connect(out);obj.sig=sig}
    list.forEach((f,i)=>{if(obj.fx[i])obj.fx[i].set(f.p,bpm)})}
  sync(P,tracks,opt={}){
    const c=this.ctx,seen=new Set(),solo=tracks.some(t=>t.solo);
    for(const t of tracks){seen.add(t.id);let h=this.chs.get(t.id);
      if(!h){h={i:G(c),v:G(c),p:c.createStereoPanner(),m:G(c),s:[G(c,0),G(c,0)],fx:[],sig:null,an:this.mkAn()};h.v.connect(h.p);h.p.connect(h.m);h.m.connect(this.sum);h.m.connect(h.an.i);h.s.forEach((s,i)=>{h.m.connect(s);s.connect(this.bus[i].i)});this.chs.set(t.id,h)}
      this.chain(h,h.i,h.v,t.fx,P.bpm);const A=t.auto||{},run=opt.auto;
      if(!(run&&A.vol&&A.vol.length))glide(c,h.v.gain,db2g(A.vol&&A.vol.length&&opt.beat!=null?autoVal(A.vol,opt.beat):t.vol));
      if(!(run&&A.pan&&A.pan.length))glide(c,h.p.pan,A.pan&&A.pan.length&&opt.beat!=null?autoVal(A.pan,opt.beat):t.pan);
      glide(c,h.m.gain,t.mute||(solo&&!t.solo)?0:1);
      if(!(run&&A.sA&&A.sA.length))glide(c,h.s[0].gain,A.sA&&A.sA.length&&opt.beat!=null?autoVal(A.sA,opt.beat):t.sA);glide(c,h.s[1].gain,t.sB)}
    for(const [id,h] of this.chs)if(!seen.has(id)){h.fx.forEach(f=>f&&f.stop());h.m.disconnect();h.i.disconnect();this.chs.delete(id)}
    this.bus.forEach((b,i)=>{const B=P.bus[i];this.chain(b,b.i,b.o,B.fx,P.bpm);glide(c,b.o.gain,B.mute?0:db2g(B.vol))});
    const m={fx:this.mfx,sig:this.msig};this.chain(m,this.sum,this.mvol,P.master.fx,P.bpm);this.mfx=m.fx;this.msig=m.sig;glide(c,this.mvol.gain,db2g(P.master.vol))}
}
function autoVal(pts,b){if(b<=pts[0].b)return pts[0].v;for(let i=1;i<pts.length;i++)if(b<=pts[i].b){const p=pts[i-1],q=pts[i];return q.b==p.b?q.v:lerp(p.v,q.v,(b-p.b)/(q.b-p.b))}return pts[pts.length-1].v}
const AUTO={vol:['Volume',-60,6,0,'dB'],pan:['Pan',-1,1,0,'pan'],sA:['Reverb send',0,1,0,'%']};
function autoSched(rack,tracks,a,b,tm){for(const t of tracks){const h=rack.chs.get(t.id);if(!h||!t.auto)continue;for(const k in AUTO){const pts=t.auto[k];if(!pts||!pts.length)continue;const pr=k=='vol'?h.v.gain:k=='pan'?h.p.pan:h.s[0].gain,cv=v=>k=='vol'?db2g(v):v,n=Math.max(1,Math.ceil((b-a)/.125));
    pr.setValueAtTime(cv(autoVal(pts,a)),tm(a));for(let i=1;i<=n;i++){const q=a+(b-a)*i/n;pr.linearRampToValueAtTime(cv(autoVal(pts,q)),tm(q))}}}}

/* ---------- arrangement -> events ---------- */
const ncache=new WeakMap();
function regionNotes(r){const c=ncache.get(r);if(c&&c.rev==rev)return c.n;const out=[],o=r.o||0,per=Math.max(.125,r.c);for(let k=0;k*per<r.l-1e-6;k++)for(const n of r.notes){const s=n.s-o;if(s<-1e-6||s>=per-1e-6)continue;const st=k*per+s;if(st>=r.l-1e-6)continue;out.push({...n,s:st,l:Math.min(n.l,per-s,r.l-st)})}ncache.set(r,{rev,n:out});return out}
function studioEvents(tracks,a,b,chase,lim,onNote,onAudio){for(const t of tracks)for(const r of t.regions){const e=r.s+r.l;if(r.mute||e<=a||r.s>=b)continue;
  if(r.notes){for(const n of regionNotes(r)){const s=r.s+n.s,en=Math.min(s+n.l,e,lim);if(s>=a&&s<b)onNote(t,n,s,en-s);else if(chase&&s<a&&en>a+.05&&t.inst&&t.inst.type!='drum')onNote(t,n,a,en-a)}}
  else if(r.asset){const per=Math.max(.05,r.c);for(let k=0;k*per<r.l-1e-6;k++){const cs=r.s+k*per,ce=Math.min(cs+per,e,lim);if(cs>=a&&cs<b)onAudio(t,r,cs,ce-cs,r.o||0);else if(chase&&cs<a&&ce>a)onAudio(t,r,a,ce-a,(r.o||0)+a-cs)}}}}
function playAudio(ctx,dest,r,beat,len,off,t,spb,onend){const as=assets.get(r.asset);if(!as)return null;const s=ctx.createBufferSource(),g=G(ctx,0),gn=db2g(r.g||0),o=off*spb;let d=len*spb;if(o>=as.buf.duration)return null;d=Math.min(d,as.buf.duration-o);if(d<=0)return null;
  s.buffer=as.buf;const lb=beat-r.s,env=q=>{let v=1;if(r.fi>0&&q<r.fi)v*=q/r.fi;const z=r.l-q;if(r.fo>0&&z<r.fo)v*=Math.max(0,z/r.fo);return v*gn};
  const eb=lb+d/spb,de=Math.min(.003,d/4),pts=[lb,r.fi||0,r.l-(r.fo||0),eb].filter(q=>q>=lb&&q<=eb).sort((x,y)=>x-y);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(env(lb+de/spb),t+de);for(const q of pts){const T=t+(q-lb)*spb;if(T>t+de&&T<t+d-de)g.gain.linearRampToValueAtTime(env(q),T)}g.gain.linearRampToValueAtTime(env(eb-de/spb),t+d-de);g.gain.linearRampToValueAtTime(0,t+d);
  s.connect(g);g.connect(dest);s.start(t,o,d+.01);const v={t,end:t+d,done:false,stop(at){if(v.done)return;at=Math.max(at,ctx.currentTime);try{if(at<=t){g.gain.cancelScheduledValues(0);g.gain.value=0;s.stop(at)}else{g.gain.setTargetAtTime(0,at,.004);s.stop(at+.03)}}catch(e){}}};s.onended=()=>{v.done=true;try{g.disconnect()}catch(e){}if(onend)onend(v)};return v}

/* ---------- live player ---------- */
const SR=44100;
class Engine{
  constructor(){this.ctx=null;this.on=false;this.act=new Set();this.segs=[];this.hats=new Map();this.held=new Map()}
  init(){if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;try{this.ctx=new C({latencyHint:'interactive',sampleRate:SR})}catch(e){this.ctx=new C()}this.rack=new Rack(this.ctx);this.trk=new Rack(this.ctx,this.rack.sum);
      const cb=()=>{try{this.tick()}catch(e){console.error(e)}};
      try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'])));w.onmessage=cb;w.onerror=()=>setInterval(cb,25)}catch(e){setInterval(cb,25)}}
    if(this.ctx.state!='running')this.ctx.resume();return this.ctx}
  add(v){if(v)this.act.add(v)}
  sync(P){if(!this.ctx)return;this.rack.sync(P,P.tracks,{auto:this.on&&this.mode=='studio',beat:this.pos()});this.trk.sync({bpm:P.bpm,bus:TBUS,master:{vol:0,fx:[]}},trackerChannels(P.trk))}
  play(P,o){this.stop();this.init();this.P=P;this.mode=o.mode||'studio';this.o=o;this.from=o.from||0;this.on=true;this.chase=true;this.next=this.from;
    const spb=60/P.bpm,ci=o.countIn||0,t0=this.ctx.currentTime+.08+ci*spb;this.segs=[{b:this.from,t:t0,spb}];this.sync(P);this.lead=ci;for(let i=0;i<ci;i++)this.click(t0-(ci-i)*spb,i%P.num==0);this.startT=t0;this.tick()}
  stop(){if(!this.on)return;const p=this.pos();this.on=false;const n=this.ctx.currentTime;for(const v of this.act)v.stop(n+.002,true);this.act.clear();this.hats.clear();this.stopPos=p;
    for(const h of[...this.rack.chs.values()])for(const pr of[h.v.gain,h.p.pan,h.s[0].gain])pr.cancelScheduledValues(0);if(this.P)this.sync(this.P)}
  seg(){return this.segs[this.segs.length-1]}
  tm(b){const s=this.seg();return s.t+(b-s.b)*s.spb}
  pos(){if(!this.on)return this.stopPos||0;const n=this.ctx.currentTime-(this.ctx.outputLatency||0);let s=this.segs[0];for(const q of this.segs)if(q.t<=n)s=q;return Math.max(s.b,s.b+(n-s.t)/s.spb)}
  setBpm(bpm){if(!this.on)return;this.segs.push({b:this.next,t:this.tm(this.next),spb:60/bpm})}
  loopEnd(){if(this.mode!='studio')return this.o.len();const c=this.P.cycle;return c.on&&!this.noLoop&&c.b>c.a&&this.next<c.b-1e-9?c.b:Infinity}
  tick(){if(!this.on)return;const now=this.ctx.currentTime;let guard=0;
    while(this.on&&this.tm(this.next)<now+.16&&guard++<400){let L=this.loopEnd();
      if(this.mode!='studio'&&this.next>=L-1e-9){this.wrap(this.next,0);L=this.loopEnd()}
      const a=this.next,b=Math.min(a+.125,L),tm=q=>Math.max(this.tm(q),now+.002);
      if(this.mode=='studio'){studioEvents(this.P.tracks,a,b,this.chase,L,(t,n,s,l)=>this.note(t,n,tm(s),l*this.seg().spb),(t,r,s,l,o)=>{const h=this.rack.chs.get(t.id);if(h)this.add(playAudio(this.ctx,h.i,r,s,l,o,tm(s),this.seg().spb,v=>this.act.delete(v)))});
        autoSched(this.rack,this.P.tracks,a,b,tm);if(this.P.metro)for(let q=Math.ceil(a-1e-9);q<b-1e-9;q++)this.click(tm(q),q%(this.P.num*4/this.P.den)==0)}
      else{for(const e of this.o.events(a,b)){const h=this.trk.chs.get('T'+e.tr);if(h&&e.inst)this.voice('T'+e.tr,h.i,e.inst,e.p,e.v,tm(e.s),e.l*this.seg().spb,e.x)}if(this.P.metro)for(let q=Math.ceil(a-1e-9);q<b-1e-9;q++)this.click(tm(q),q%4==0)}
      this.chase=false;this.next=b;if(b>=L-1e-9){if(this.mode=='studio')this.wrap(b,this.P.cycle.a);else this.wrap(b,0)}
    }
    while(this.segs.length>2&&this.segs[1].t<now-.5)this.segs.shift()}
  wrap(at,to){const s=this.seg(),t=this.tm(at);this.segs.push({b:to,t,spb:s.spb});this.next=to;this.chase=true;if(this.onwrap)this.onwrap()}
  voice(key,dest,inst,p,v,t,l,x){const V=playVoice(this.ctx,dest,inst,p,v,t,l,x,q=>this.act.delete(q));if(!V)return null;if(inst.type=='drum'){if(p==46)this.hats.set(key,V);else if((p==42||p==44)&&this.hats.has(key)){this.hats.get(key).stop(t);this.hats.delete(key)}}this.add(V);return V}
  note(t,n,at,l){const h=this.rack.chs.get(t.id);if(h&&t.inst)this.voice(t.id,h.i,t.inst,n.p,n.v,at,l,n.x)}
  click(t,hi){const c=this.ctx,o=c.createOscillator(),g=G(c,0);o.frequency.value=hi?1760:1175;g.gain.setValueAtTime(.22,t);g.gain.setTargetAtTime(0,t,.012);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.1);const v={t,stop(at){try{o.stop(Math.max(at,c.currentTime))}catch(e){}}};this.add(v);o.onended=()=>this.act.delete(v)}
  down(dest,inst,p,v=.8){this.init();this.up(p);const V=playVoice(this.ctx,dest,inst,p,v,this.ctx.currentTime+.003,null,null);if(V)this.held.set(p,V)}
  up(p){const V=this.held.get(p);if(V){this.held.delete(p);if(!('note'in V))V.stop(this.ctx.currentTime)}}
  blip(dest,inst,p,v=.8,l=.25,x){this.init();const V=playVoice(this.ctx,dest,inst,p,v,this.ctx.currentTime+.004,l,x,q=>this.act.delete(q));this.add(V)}
}
const TBUS=[{vol:0,mute:true,fx:[]},{vol:0,mute:true,fx:[]}];
const trackerChannels=T=>{const solo=T.tr.some(t=>t.solo);return T.tr.map((t,i)=>({id:'T'+i,vol:t.vol,pan:t.pan||0,mute:t.mute||(solo&&!t.solo),solo:false,fx:[],sA:0,sB:0}))};

/* ---------- offline render ---------- */
/* add voices one second at a time so long songs render quickly; falls back to adding them all at once */
function chunked(ctx,ev){ev.sort((a,b)=>a[0]-b[0]);let i=0;const add=T=>{while(i<ev.length&&ev[i][0]<T)ev[i++][1]()};const len=ctx.length/ctx.sampleRate;if(typeof ctx.suspend!='function'){add(Infinity);return ctx.startRendering()}
  try{for(let t=1;t<len;t++)ctx.suspend(t).then(()=>{try{add(t+1.1)}finally{ctx.resume()}}).catch(()=>{});add(1.1)}catch(e){add(Infinity)}return ctx.startRendering()}
async function renderStudio(P,from,to,{ids=null,tail=2,dry=false}={}){const spb=60/P.bpm,len=Math.ceil(((to-from)*spb+tail)*SR),ctx=new OfflineAudioContext(2,Math.max(1,len),SR),R=new Rack(ctx);
  const Q=dry?{...P,master:{vol:0,fx:[]}}:P,tr=ids?P.tracks.map(t=>ids.includes(t.id)?{...t,solo:false,mute:false}:{...t,solo:false,mute:true}):P.tracks;R.sync(Q,tr,{auto:true,beat:from});
  const solo=tr.some(t=>t.solo),live=tr.filter(t=>!(t.mute||(solo&&!t.solo))),tm=b=>(b-from)*spb,hats=new Map();
  const ev=[];studioEvents(live,from,to,true,to,(t,n,s,l)=>ev.push([s,()=>{const V=playVoice(ctx,R.chs.get(t.id).i,t.inst,n.p,n.v,tm(s),l*spb,n.x);if(V&&t.inst.type=='drum'){if(n.p==46)hats.set(t.id,V);else if((n.p==42||n.p==44)&&hats.has(t.id)){hats.get(t.id).stop(tm(s));hats.delete(t.id)}}}]),(t,r,s,l,o)=>ev.push([s,()=>playAudio(ctx,R.chs.get(t.id).i,r,s,l,o,tm(s),spb)]));
  autoSched(R,live,from,to,tm);return chunked(ctx,ev.map(e=>[tm(e[0]),e[1]]))}
async function renderTracker(P,events,len,tail=1.5){const spb=60/P.bpm,ctx=new OfflineAudioContext(2,Math.ceil((len*spb+tail)*SR),SR),R=new Rack(ctx);R.sync({bpm:P.bpm,bus:TBUS,master:{vol:0,fx:[]}},trackerChannels(P.trk));const hats=new Map();return chunked(ctx,events.filter(e=>e.inst).map(e=>[e.s*spb,()=>{const V=playVoice(ctx,R.chs.get('T'+e.tr).i,e.inst,e.p,e.v,e.s*spb,e.l*spb,e.x);if(V&&e.inst.type=='drum'){if(e.p==46)hats.set(e.tr,V);else if((e.p==42||e.p==44)&&hats.has(e.tr)){hats.get(e.tr).stop(e.s*spb);hats.delete(e.tr)}}}]))}

/* ---------- audio utilities ---------- */
function newBuf(chs,sr){const b=new AudioBuffer({numberOfChannels:chs.length,length:Math.max(1,chs[0].length),sampleRate:sr});chs.forEach((d,c)=>b.getChannelData(c).set(d));return b}
const bufCh=b=>Array.from({length:Math.min(2,b.numberOfChannels)},(_,c)=>b.getChannelData(c));
function wavBytes(chs,sr,bits=16){const n=chs[0].length,C=chs.length,B=bits/8,out=new ArrayBuffer(44+n*C*B),v=new DataView(out),w=(o,s)=>{for(let i=0;i<4;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*C*B,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,C,true);v.setUint32(24,sr,true);v.setUint32(28,sr*C*B,true);v.setUint16(32,C*B,true);v.setUint16(34,bits,true);w(36,'data');v.setUint32(40,n*C*B,true);
  let o=44;for(let i=0;i<n;i++)for(let c=0;c<C;c++){const x=clamp(chs[c][i],-1,1);if(bits==16){v.setInt16(o,Math.round(x*32767),true);o+=2}else{const q=Math.round(x*8388607);v.setUint8(o,q&255);v.setUint8(o+1,(q>>8)&255);v.setUint8(o+2,(q>>16)&255);o+=3}}return new Uint8Array(out)}
function wavRead(u8){const v=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),C=v.getUint16(22,true),sr=v.getUint32(24,true),n=v.getUint32(40,true)/(C*2),ch=Array.from({length:C},()=>new Float32Array(n));let o=44;for(let i=0;i<n;i++)for(let c=0;c<C;c++){ch[c][i]=v.getInt16(o,true)/32767;o+=2}return newBuf(ch,sr)}
/* time-stretch: overlap-add with best-match alignment (WSOLA) */
function stretch(chs,sr,ratio){const n=chs[0].length,W=Math.round(sr*.06)&~1,H=W/2,S=Math.round(sr*.012),out=chs.map(()=>new Float32Array(Math.ceil(n*ratio)+W)),win=new Float32Array(W);for(let i=0;i<W;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/W);
  const m=chs[0];let prev=0;const N=Math.floor(n*ratio);
  for(let o=0,k=0;o<N;o+=H,k++){let p=Math.round(o/ratio);if(k){const tgt=prev+H;let best=-Infinity,bp=p;for(let d=-S;d<=S;d+=4){const q=p+d;if(q<0||q+H>=n||tgt+H>=n)continue;let s=0;for(let i=0;i<H;i+=8)s+=m[q+i]*m[tgt+i];if(s>best){best=s;bp=q}}p=bp}
    for(let c=0;c<chs.length;c++)for(let i=0;i<W;i++){const x=p+i<n&&p+i>=0?chs[c][p+i]:0;out[c][o+i]+=x*(k==0&&i<H?1:win[i])}prev=p}
  return out.map(d=>d.slice(0,Math.max(1,N)))}
function resample(ch,rate){const n=Math.max(1,Math.floor(ch.length/rate)),o=new Float32Array(n);for(let i=0;i<n;i++){const x=i*rate,j=Math.floor(x),f=x-j;o[i]=ch[j]*(1-f)+(ch[j+1]||0)*f}return o}
function transients(ch,sr){const h=Math.round(sr*.005),n=Math.floor(ch.length/h),e=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(let j=0;j<h;j++){const x=ch[i*h+j];s+=x*x}e[i]=Math.log10(1e-6+s/h)}const r=[0];let last=0;for(let i=4;i<n;i++){let m=0;for(let j=1;j<=4;j++)m+=e[i-j]/4;if(e[i]-m>.7&&e[i]>-4&&(i-last)*h>sr*.08){r.push(Math.max(0,i*h-Math.round(sr*.004)));last=i}}return r.map(x=>x/sr)}
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
function zip(files){const T=new Uint32Array(256).map((_,i)=>{for(let k=0;k<8;k++)i=i&1?0xEDB88320^(i>>>1):i>>>1;return i});const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return ~c>>>0};const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  for(const f of files){const nm=enc.encode(f.name),c=crc(f.data),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x5c21,true);h.setUint32(14,c,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,nm.length,true);parts.push(new Uint8Array(h.buffer),nm,f.data);
    const e=new DataView(new ArrayBuffer(46));e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x800,true);e.setUint16(14,0x5c21,true);e.setUint32(16,c,true);e.setUint32(20,f.data.length,true);e.setUint32(24,f.data.length,true);e.setUint16(28,nm.length,true);e.setUint32(42,off,true);cd.push(new Uint8Array(e.buffer),nm);off+=30+nm.length+f.data.length}
  const cl=cd.reduce((a,x)=>a+x.length,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,files.length,true);z.setUint16(10,files.length,true);z.setUint32(12,cl,true);z.setUint32(16,off,true);
  const all=[...parts,...cd,new Uint8Array(z.buffer)],o=new Uint8Array(all.reduce((a,x)=>a+x.length,0));let p=0;for(const x of all){o.set(x,p);p+=x.length}return o}

/* ---------- MIDI files ---------- */
function midiWrite(P){const PPQ=480,vl=n=>{const r=[n&127];while(n>>=7)r.unshift((n&127)|128);return r},ch=(id,b)=>[...id].map(c=>c.charCodeAt(0)).concat([b.length>>>24&255,b.length>>>16&255,b.length>>>8&255,b.length&255],b),txt=s=>[...new TextEncoder().encode(s)];
  const us=Math.round(6e7/P.bpm),tks=[[0,255,81,3,us>>16&255,us>>8&255,us&255,0,255,88,4,P.num,Math.log2(P.den),24,8,0,255,47,0]];let c=0;
  for(const t of P.tracks){if(!t.inst)continue;const dr=t.inst.type=='drum',cn=dr?9:(c==9?++c:c)%16;if(!dr)c=(c+1)%16;const ev=[];for(const r of t.regions)if(!r.mute&&r.notes)for(const n of regionNotes(r)){const a=Math.round((r.s+n.s)*PPQ),b=Math.max(a+1,Math.round((r.s+n.s+n.l)*PPQ));ev.push([a,1,[144|cn,clamp(n.p,0,127),clamp(Math.round(n.v*127),1,127)]],[b,0,[128|cn,clamp(n.p,0,127),0]])}
    ev.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);const nm=txt(t.name).slice(0,100),b=[0,255,3,nm.length,...nm];let l=0;for(const e of ev){b.push(...vl(e[0]-l),...e[2]);l=e[0]}b.push(0,255,47,0);tks.push(b)}
  const out=ch('MThd',[0,1,tks.length>>8,tks.length&255,PPQ>>8,PPQ&255]);const parts=[Uint8Array.from(out),...tks.map(t=>{const h=ch('MTrk',[]);h.splice(4,4,t.length>>>24&255,t.length>>>16&255,t.length>>>8&255,t.length&255);const u=new Uint8Array(8+t.length);u.set(h);for(let i=0;i<t.length;i++)u[8+i]=t[i];return u})];
  const o=new Uint8Array(parts.reduce((a,x)=>a+x.length,0));let p=0;for(const x of parts){o.set(x,p);p+=x.length}return o}
function midiRead(u){const v=new DataView(u.buffer,u.byteOffset,u.byteLength);if(u.length<14||v.getUint32(0)!=0x4d546864)throw Error('not MIDI');const nt=v.getUint16(10),dv=v.getUint16(12);if(dv&0x8000)throw Error('SMPTE timing is not supported');let p=8+v.getUint32(4),bpm=null;const tracks=[];
  for(let k=0;k<nt&&p+8<=u.length;k++){const len=v.getUint32(p+4),end=Math.min(u.length,p+8+len);p+=8;let t=0,st=0,name='';const open={},by={};const vl=()=>{let r=0,b;do{b=u[p++];r=r<<7|b&127}while(b&128);return r};
    while(p<end){t+=vl();let b=u[p];if(b&128){st=b;p++}if(st==255){const ty=u[p++],l=vl();if(ty==81&&bpm==null)bpm=6e7/(u[p]<<16|u[p+1]<<8|u[p+2]);if(ty==3)name=new TextDecoder().decode(u.subarray(p,p+l));p+=l;continue}if(st==240||st==247){p+=vl();continue}
      const h=st>>4,c=st&15;if(h==12||h==13){p++;continue}const d1=u[p++],d2=u[p++];if(h!=8&&h!=9)continue;const key=c*128+d1;if(open[key]){const o=open[key];delete open[key];(by[c]=by[c]||[]).push({p:d1,s:o.t/dv,l:Math.max(.03,(t-o.t)/dv),v:o.v})}if(h==9&&d2)open[key]={t,v:d2/127}}
    p=end;for(const c in by)tracks.push({name:name||'MIDI '+(+c+1),drum:c==9,notes:by[c].sort((a,b)=>a.s-b.s)})}return{bpm,tracks}}
