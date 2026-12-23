/* ---------- generators ---------- */
const deg=(key,scale,d,oct=4)=>{const S=SCALES[scale],n=S.length,o=Math.floor(d/n);return 12*(oct+1)+key+S[((d%n)+n)%n]+12*o};
const N=(p,s,l,v=.8)=>({p,s,l,v});
const DRUMMER={
 'House':{k:'X...X...X...X...',s:'....X.......X...',h:'..X...X...X...X.',o:'..x...x...x...x.',x:'...x..x..x....x.',sn:39},
 'Techno':{k:'X...X...X...X...',s:'............x...',h:'xxXxxxXxxxXxxxXx',o:'..X...X...X...X.',x:'..........x..x..',sn:39},
 'Hip hop':{k:'X.....X...X.....',s:'....X.......X...',h:'X.x.X.x.X.x.X.x.',o:'..............x.',x:'...x...x.x.....x',sn:38},
 'Rock':{k:'X.......X.X.....',s:'....X.......X...',h:'X.x.X.x.X.x.X.x.',o:'..............x.',x:'...x......x..x..',sn:38},
 'Trap':{k:'X......X..X.....',s:'........X.......',h:'X.xxX.x.X.x.XxX.',o:'......x.........',x:'...x......x..x.x',sn:39},
 'Breakbeat':{k:'X.X.......XX....',s:'....X..x.x..X..x',h:'X.x.X.x.X.x.X.x.',o:'......x.......x.',x:'.....x.x.......x',sn:38},
 'Drum and bass':{k:'X.........X.....',s:'....X.......X...',h:'X.x.X.x.X.x.X.x.',o:'......x.........',x:'..x....x.x....x.',sn:38}
};
/* cx: simple..complex, ld: soft..loud, fill 0..1 */
function drummerNotes(d,beats){const S=DRUMMER[d.style],r=rng(d.seed*7919+13),out=[],bars=Math.ceil(beats/4),vv=(b,j=.08)=>clamp(b*(.55+.5*d.ld)+(r()-.5)*j,.08,1),sw=d.swing||0;
  const add=(p,st,v,l=.2)=>{const o=st%2==1?sw*.12:0;const s=st*.25+o;if(s<beats-1e-6)out.push(N(p,s,l,v))};
  const prob=bars>0?Array.from({length:16},()=>r()):[];
  for(let b=0;b<bars;b++){const last=(b%4)==3,fs=last&&d.fill>.05?16-Math.round(2+d.fill*6):16;
    for(let i=0;i<16;i++){const st=b*16+i,e=i%4==0;
      if(i<fs){if(S.k[i]=='X'||(S.k[i]=='x'&&r()<.6))add(36,st,vv(.95));else if(S.x[i]=='x'&&prob[i]<d.cx*.75)add(36,st,vv(.68));
        if(S.s[i]=='X')add(S.sn,st,vv(.9));else if(S.s[i]=='x'||(S.sn==38&&i%2==1&&prob[(i+5)%16]<d.cx*.28))add(38,st,vv(.32));
        if(S.sn==39&&S.s[i]=='X'&&d.cx>.45)add(38,st,vv(.55))}
      else if(i%2==0||r()<d.fill)add([38,48,45,41][Math.min(3,Math.floor((i-fs)/(16-fs)*4))],st,vv(.55+.4*(i-fs)/(16-fs)));
      if(S.o[i]=='X'||(S.o[i]=='x'&&prob[(i+3)%16]<.25+d.cx*.6))add(46,st,vv(.52),.3);else if(S.h[i]!='.')add(42,st,vv(S.h[i]=='X'?.62:.4));else if(prob[(i+9)%16]<(d.cx-.5)*.9)add(42,st,vv(.26));
      if(d.cx>.72&&i%2==0)add(70,st,vv(e?.4:.25))}
    if(b%8==0&&bars>4&&d.ld>.4)add(49,b*16,vv(.6),1)}
  return out.sort((a,b)=>a.s-b.s)}

const PROGS=[[0,5,2,6],[0,3,4,3],[5,3,0,4],[0,6,5,4]];
const triad=(k,s,d,o)=>[0,2,4].map(i=>deg(k,s==='pentatonic'||s==='chromatic'?'minor':s,d+i,o));
/* loop library: every loop is generated in the project key */
const LOOPS=[
 ...Object.keys(DRUMMER).map(st=>({cat:'Beats',name:st+' beat',pre:st=='Trap'||st=='Hip hop'?'Deep 8 kit':st=='Rock'||st=='Breakbeat'?'Live room kit':'Punch 9 kit',beats:8,gen:()=>drummerNotes({style:st,cx:.4,ld:.8,fill:0,swing:st=='Hip hop'?.6:.1,seed:3},8)})),
 {cat:'Beats',name:'Shaker groove',pre:'Dusty kit',beats:4,gen:()=>Array.from({length:16},(_,i)=>N(70,i*.25,.2,i%4==2?.8:i%2?.3:.5))},
 {cat:'Bass',name:'Octave pulse',pre:'Rubber funk',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>Array.from({length:8},(_,i)=>N(deg(k,s,d,1)+(i%2?12:0),b*4+i*.5,.35,i%2?.65:.85)))},
 {cat:'Bass',name:'Acid runner',pre:'Acid line',beats:4,gen:(k,s)=>{const q=[0,0,7,0,2,0,0,4,0,7,0,0,-1,0,2,4];return q.map((d,i)=>N(deg(k,s,d,2),i*.25,i%3==0?.3:.18,[.9,.5,.6,.95][i%4]))}},
 {cat:'Bass',name:'Sub anchor',pre:'Round sub',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>[N(deg(k,s,d,1),b*4,1.4,.9),N(deg(k,s,d,1),b*4+1.75,.6,.7),N(deg(k,s,d,1),b*4+2.5,1.3,.8)])},
 {cat:'Bass',name:'Walking fingers',pre:'Fingered bass',beats:16,gen:(k,s)=>PROGS[1].flatMap((d,b)=>[0,2,4,5].map((x,i)=>N(deg(k,s,d+x,1),b*4+i,.85,i?.7:.9)))},
 {cat:'Chords',name:'Slow pad bed',pre:'Slow dawn',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>triad(k,s,d,3).map(p=>N(p,b*4,3.95,.65)))},
 {cat:'Chords',name:'Electric piano stabs',pre:'Warm electric piano',beats:16,gen:(k,s)=>PROGS[2].flatMap((d,b)=>[0,1.5,2.75].flatMap((t,i)=>[...triad(k,s,d,3),deg(k,s,d+6,3)].map(p=>N(p,b*4+t,i==0?1.2:.6,i?.55:.75))))},
 {cat:'Chords',name:'Strings swell',pre:'String section',beats:16,gen:(k,s)=>PROGS[3].flatMap((d,b)=>[...triad(k,s,d,3),deg(k,s,d,4)].map(p=>N(p,b*4,3.9,.7)))},
 {cat:'Chords',name:'Offbeat saws',pre:'Wide supersaw',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>[.5,1.5,2.5,3.5].flatMap(t=>triad(k,s,d,4).map(p=>N(p,b*4+t,.3,.6))))},
 {cat:'Melody',name:'Rolling pluck',pre:'Short saw pluck',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>Array.from({length:16},(_,i)=>N(deg(k,s,d+[0,2,4,7,4,2,7,9][i%8],4),b*4+i*.25,.2,i%4?.5:.8)))},
 {cat:'Melody',name:'Kalimba question',pre:'Kalimba',beats:8,gen:(k,s)=>[[7,0],[9,.75],[11,1.5],[9,2.5],[7,3.25],[4,4],[7,4.75],[9,5.5],[6,6.5]].map(([d,t])=>N(deg(k,s,d,4),t,.6,.75))},
 {cat:'Melody',name:'Bell arpeggio',pre:'Glass bells',beats:16,gen:(k,s)=>PROGS[0].flatMap((d,b)=>[0,4,7,9,7,4,2,4].map((x,i)=>N(deg(k,s,d+x,4),b*4+i*.5,.45,i%2?.45:.65)))},
 {cat:'Melody',name:'Whistle hook',pre:'Mono whistle',beats:16,gen:(k,s)=>[[4,0,1.4],[5,1.5,.4],[4,2,.9],[2,3,.9],[0,4,2.6],[2,7,.9],[4,8,1.4],[7,9.5,1.4],[6,11,.9],[4,12,3.4]].map(([d,t,l])=>N(deg(k,s,d,5),t,l,.75))},
 {cat:'Melody',name:'Nylon picking',pre:'Nylon string',beats:16,gen:(k,s)=>PROGS[1].flatMap((d,b)=>[0,4,7,9,11,9,7,4].map((x,i)=>N(deg(k,s,d+x,3),b*4+i*.5,1.2,i?.55:.8)))}
];

/* ---------- project factory ---------- */
let colorN=0;
function mkTrack(o={}){return{id:uid(),name:'Track',kind:'inst',color:COLORS[colorN++%COLORS.length],vol:-6,pan:0,mute:false,solo:false,arm:false,inst:null,fx:[],sA:0,sB:0,regions:[],auto:{vol:[],pan:[],sA:[]},...o}}
function trackFromPreset(n,o={}){const p=preset(n);return mkTrack({name:p.name,kind:p.inst.type=='drum'?'drum':'inst',inst:p.inst,fx:p.fx,...o})}
const mkRegion=(name,s,l,notes,o={})=>({id:uid(),name,s,l,c:o.c||l,o:0,loop:!!o.c,mute:false,notes,...o});
const mkAudioRegion=(name,s,l,asset,o={})=>({id:uid(),name,s,l,c:l,o:0,loop:false,mute:false,asset,g:0,fi:0,fo:0,...o});
function emptyTracker(){const pr=['Punch 9 kit','Acid line','Short saw pluck','Slow dawn','Chip square','Glass bells','Round sub','Nylon string'];
  return{song:Array.from({length:8},()=>Array(128).fill(null)),chains:{0:mkChain()},phrases:{0:mkPhrase()},insts:Array.from({length:16},(_,i)=>{const p=preset(pr[i%8]);return{name:p.name,inst:p.inst,vol:1}}),tr:Array.from({length:8},()=>({vol:-6,pan:0,mute:false,solo:false})),swing:50}}
function mkChain(){return Array.from({length:16},()=>({p:null,t:0}))}
function mkStep(){return{n:null,v:null,i:null,f:[[null,0],[null,0],[null,0]]}}
function mkPhrase(){return Array.from({length:16},mkStep)}
function newProject(name='Untitled'){return{v:1,name,bpm:120,num:4,den:4,key:9,scale:'minor',metro:false,cycle:{on:false,a:0,b:16},bars:64,markers:[],tracks:[],master:{vol:0,fx:[]},bus:[{name:'Reverb bus',vol:0,mute:false,fx:[mkFx('reverb',{size:2.8,mix:1})]},{name:'Echo bus',vol:-4,mute:false,fx:[mkFx('delay',{mix:1,fb:.45})]}],trk:emptyTracker()}}

/* ---------- tracker ---------- */
const CMDS={ARP:'Arpeggio: x and y semitones',CHA:'Chance the note plays (FF always)',CUT:'Filter cutoff',DEL:'Delay by ticks (6 per step)',HOP:'End the phrase here',KIL:'Kill the note after ticks',PAN:'Pan (80 centre)',PIT:'Slide by semitones (80 none)',RET:'Retrigger every x ticks',SMP:'Sample start',TSP:'Transpose (80 none)',VOL:'Volume (80 normal)'};
const CMDK=Object.keys(CMDS);
const hx=(v,n=2)=>v==null?'-'.repeat(n):v.toString(16).toUpperCase().padStart(n,'0');
function phraseLen(ph){for(let i=0;i<16;i++)if(ph[i].f.some(f=>f[0]=='HOP'))return i+1;return 16}
/* mode: 'song' (from row), 'chain', 'phrase'  -> {ev,len,map} */
function flatten(T,mode,opt={}){const ev=[],map=[];let len=0;const r=Math.random,sw=((T.swing||50)/50-1)*.25;
  for(let k=0;k<8;k++){const seq=[];
    const pushChain=(ci,row)=>{const ch=T.chains[ci];if(!ch)return false;let any=false;for(let q=0;q<16;q++){if(ch[q].p==null)break;any=true;seq.push({ph:ch[q].p,t:ch[q].t,c:ci,cr:q,row})}return any};
    if(mode=='song'){for(let row=opt.row||0;row<128;row++){const c=T.song[k][row];if(c==null||!pushChain(c,row))break}}
    else if(k!=(opt.tr||0))continue;else if(mode=='chain')pushChain(opt.chain,0);else seq.push({ph:opt.phrase,t:opt.tsp||0,c:null,cr:0,row:0});
    if(!seq.length)continue;
    const st=[];let t=0;for(const q of seq){const ph=T.phrases[q.ph];const L=ph?phraseLen(ph):16;map.push({tr:k,s:t,e:t+L*.25,...q});if(ph)for(let i=0;i<L;i++)st.push({t:t+i*.25+(i%2?sw:0),s:ph[i],tsp:q.t});t+=L*.25}
    len=Math.max(len,t);let inst=null;
    for(let i=0;i<st.length;i++){const{s,tsp}=st[i];if(s.i!=null)inst=s.i;if(s.n==null||s.n<0)continue;const I=T.insts[inst==null?0:inst];const fx={};for(const f of s.f)if(f[0])fx[f[0]]=f[1];
      if(fx.CHA!=null&&r()*255>fx.CHA)continue;
      let at=st[i].t+(fx.DEL!=null?Math.min(fx.DEL,24)*.25/6:0),end=t;for(let j=i+1;j<st.length;j++){const z=st[j].s,d=z.f.find(f=>f[0]=='DEL'),kl=z.f.find(f=>f[0]=='KIL');if(z.n!=null){end=st[j].t+(d&&z.n>=0?Math.min(d[1],24)*.25/6:0);break}if(kl){end=st[j].t+kl[1]*.25/6;break}}
      if(fx.KIL!=null)end=Math.min(end,at+Math.max(1,fx.KIL)*.25/6);end=Math.min(end,at+32);if(end-at<.01)continue;
      const dr=I.inst.type=='drum',v=clamp((s.v==null?100:s.v)/127*(fx.VOL!=null?fx.VOL/128:1),0,1)*I.vol,p=s.n+(dr?0:tsp)+(fx.TSP!=null?fx.TSP-128:0),x={};let hasX=false;if(v<=0)continue;
      if(fx.CUT!=null){x.cut=fx.CUT/255;hasX=true}if(fx.PAN!=null){x.pan=clamp((fx.PAN-128)/127,-1,1);hasX=true}if(fx.PIT!=null&&fx.PIT!=128){x.sl=fx.PIT-128;x.sd=.5;hasX=true}if(fx.SMP!=null){x.st=fx.SMP/256;hasX=true}
      const put=(p2,s2,l2,v2=v)=>ev.push({tr:k,ii:inst==null?0:inst,inst:I.inst,p:clamp(p2,0,127),s:s2,l:l2,v:Math.min(1,v2),x:hasX?x:undefined});
      if(fx.ARP){const o=[0,fx.ARP>>4,fx.ARP&15],g=.25/3;for(let z=0,q=at;q<end-1e-6&&z<384;z++,q+=g)put(p+o[z%3],q,Math.min(g,end-q))}
      else if(fx.RET){const g=Math.max(1,fx.RET&15)*.25/6,lim=Math.min(end,at+.25);let z=0;for(let q=at;q<lim-1e-6;q+=g,z++)put(p,q,Math.min(g,end-q),v*(1-z*.05))}
      else put(p,at,end-at)}}
  ev.sort((a,b)=>a.s-b.s);return{ev,len:len||4,empty:!ev.length,map}}

/* ---------- demo ---------- */
function demoTracker(T){const S=(ph,i,n,v,ins,...f)=>{const s=T.phrases[ph][i];s.n=n;s.v=v;s.i=ins;f.forEach((x,j)=>s.f[j]=x)};
  const names=['Punch kit','Acid line','Saw pluck','Slow dawn','Chip lead'];names.forEach((n,i)=>T.insts[i].name=n);T.insts[0].inst=preset('Punch 9 kit').inst;T.insts[1].vol=.8;T.insts[3].vol=.75;T.insts[4].vol=.55;
  for(let i=0;i<8;i++){T.phrases[i]=mkPhrase();}for(let i=0;i<6;i++)T.chains[i]=mkChain();
  for(const ph of[0,1]){for(const i of[0,4,8,12])S(ph,i,36,120,0);for(const i of[2,6,10,14])S(ph,i,i==14?46:42,90,0);S(ph,3,42,45,0)}S(1,7,36,80,0);S(1,14,38,96,0,['RET',2]);S(1,15,38,110,0);
  for(const i of[4,12])S(2,i,39,112,0);S(2,15,37,70,0);
  [0,,12,0,,3,,0,,12,,10,7,,3,].forEach((d,i)=>{if(d!=null)S(3,i,33+d,i%4==0?118:88,1,...(i%4==0?[['CUT',0x60+i*6]]:i==11?[['PIT',0x85]]:[]))});
  [0,,7,,12,,15,,7,,12,,19,,15,].forEach((d,i)=>{if(d!=null)S(4,i,57+d,i%4?74:100,2,...(i==12?[['DEL',2]]:[]))});
  S(5,0,45,84,3);S(6,0,69,92,4,['ARP',0x37]);S(6,6,72,84,4,['ARP',0x49]);S(6,10,76,88,4,['ARP',0x37],['VOL',0x70]);S(6,14,-1,null,null);
  T.phrases[4][14].f[0]=['CHA',0xA0];
  const C=(c,...a)=>a.forEach(([p,t],i)=>T.chains[c][i]={p,t:t||0});C(0,[0],[1]);C(1,[2],[2]);C(2,[3],[3,-4],[3,3],[3,-2]);C(3,[4],[4,-4],[4,3],[4,-2]);C(4,[5],[5,-4],[5,3],[5,-2]);C(5,[6],[6,-4],[6,3],[6,-2]);
  const put=(k,...r)=>r.forEach((c,i)=>T.song[k][i]=c);put(0,0,0,0,0);put(1,1,1,1,1);put(2,2,2);put(3,3,3);put(4,4,4);put(5,5,5)}
function demoProject(){colorN=0;const P=newProject('Harbour lights');P.bpm=112;P.key=9;P.scale='minor';P.cycle={on:false,a:16,b:48};
  const k=9,s='minor',L=n=>LOOPS.find(l=>l.name==n),g=n=>L(n).gen(k,s);
  const dr={style:'House',cx:.45,ld:.8,fill:.4,swing:.25,seed:4},t=[];
  t.push(trackFromPreset('Punch 9 kit',{name:'Drummer',vol:-5,regions:[mkRegion('Intro hats',16,16,g('Shaker groove').concat([]),{c:4}),mkRegion('House groove',32,32,drummerNotes(dr,32),{drummer:dr}),mkRegion('Full groove',64,32,drummerNotes({...dr,cx:.8,seed:6},32),{drummer:{...dr,cx:.8,seed:6}})]}));
  t.push(trackFromPreset('Rubber funk',{name:'Funk bass',vol:-9,regions:[mkRegion('Octave bass',32,64,g('Octave pulse'),{c:16})]}));
  t.push(trackFromPreset('Slow dawn',{name:'Dawn pad',vol:-8,sA:.25,regions:[mkRegion('Pad chords',0,96,g('Slow pad bed'),{c:16})],auto:{vol:[{b:0,v:-24},{b:16,v:-8},{b:80,v:-8},{b:96,v:-22}],pan:[],sA:[]}}));
  t.push(trackFromPreset('Warm electric piano',{name:'Electric piano',vol:-10,pan:-.2,sA:.15,regions:[mkRegion('Keys',32,32,PROGS[0].flatMap((d,b)=>[0,1.5,2.75].flatMap((q,i)=>[...triad(k,s,d,3),deg(k,s,d+6,3)].map(p=>N(p,b*4+q,i?.6:1.2,i?.5:.7)))),{c:16})]}));
  t.push(trackFromPreset('Short saw pluck',{name:'Rolling pluck',vol:-13,pan:.25,sB:.2,regions:[mkRegion('Pluck A',16,16,g('Rolling pluck')),mkRegion('Pluck B',48,48,g('Rolling pluck'),{c:16})]}));
  t.push(trackFromPreset('Mono whistle',{name:'Lead',vol:-11,sA:.3,sB:.15,regions:[mkRegion('Hook',64,16,g('Whistle hook')),mkRegion('Hook again',80,16,g('Whistle hook'))]}));
  P.tracks=t;P.master.fx=[mkFx('eq',{hp:28,lg:1,hg:1.5}),mkFx('comp',{th:-14,ra:2,at:.03,mk:0})];
  P.markers=[{b:0,n:'Intro'},{b:32,n:'Verse'},{b:64,n:'Chorus'}];demoTracker(P.trk);return P}
