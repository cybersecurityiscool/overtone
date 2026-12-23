/* ---------- commands ---------- */
let clipB=null;
const CM={
 play(){if(S.view=='tracker'){E.on?stopPlay():trkPlay(TC.pane=='inst'?'phrase':TC.pane);renderTr();return}E.on?stopPlay():startPlay(S.play)},
 stop(){if(E.on)stopPlay();else{S.play=0;S.x=0;E.stopPos=0;dirty=true}renderTr()},
 start(){const c=P.cycle;S.play=c.on&&S.play>c.a?c.a:0;if(S.play<S.x)S.x=S.play;if(E.on&&E.mode=='studio')startPlay(S.play);dirty=true},
 record(){if(S.view=='tracker')CM.studio();S.rec?stopPlay():startRec()},
 cycle(){P.cycle.on=!P.cycle.on;commit()},metro(){P.metro=!P.metro;commit()},undo(){flushT();restore(-1)},redo(){restore(1)},
 studio(){flushT();if(E.on&&E.mode=='tracker')stopPlay();S.view='studio';render()},tracker(){if(E.on)stopPlay();S.view='tracker';render()},
 loops(){S.loops=!S.loops;render()},mixer(){S.tab=='mix'&&S.bot?S.bot=false:(S.tab='mix',S.bot=true);render()},editor(){S.tab=='edit'&&S.bot?S.bot=false:(S.tab='edit',S.bot=true);render()},sound(){S.tab='sound';S.bot=true;render()},
 automation(){S.auto=!S.auto;renderBar();dirty=true},keyboard(){S.kbd=!S.kbd;renderKbd();renderTop()},
 delete(){const q=PR.sel.size&&S.bot&&S.tab=='edit'&&selR()[0];if(q&&q.r.notes){q.r.notes=q.r.notes.filter(n=>!PR.sel.has(n));PR.sel.clear();delete q.r.drummer;return commit()}const s=selR();if(!s.length)return;s.forEach(({t,r})=>t.regions.splice(t.regions.indexOf(r),1));S.sel.clear();commit()},
 deltrack(){const t=selT();if(t)delTrack(t)},
 duplicate(){const s=selR();if(!s.length)return;const a=Math.min(...s.map(q=>q.r.s)),z=Math.max(...s.map(q=>q.r.s+q.r.l));S.sel=new Set(s.map(({t,r})=>{const n=clone(r);n.id=uid();n.s+=z-a;t.regions.push(n);return n.id}));fitBars();commit()},
 copy(){const s=selR();if(!s.length)return;const a=Math.min(...s.map(q=>q.r.s));clipB=s.map(({t,r})=>({t:t.id,k:t.kind=='audio',r:{...clone(r),s:r.s-a}}));toast(s.length==1?'Region copied':s.length+' regions copied')},cut(){CM.copy();const s=selR();s.forEach(({t,r})=>t.regions.splice(t.regions.indexOf(r),1));S.sel.clear();if(s.length)commit()},
 paste(){if(!clipB)return;const at=E.on?snapBar(curPos()):S.play,o=[];for(const c of clipB){let t=clipB.length==1&&selT()&&(selT().kind=='audio')==c.k?selT():tById(c.t);if(!t)continue;const r=clone(c.r);r.id=uid();r.s+=at;t.regions.push(r);o.push(r)}S.sel=new Set(o.map(r=>r.id));if(o.length&&!E.on)S.play=Math.max(...o.map(r=>r.s+r.l));fitBars();commit()},
 all(){const q=selR()[0];if(PR.sel.size&&q&&q.r.notes)PR.sel=new Set(q.r.notes);else P.tracks.forEach(t=>t.regions.forEach(r=>S.sel.add(r.id)));render()},
 split(){const b=curPos();let s=selR().filter(({r})=>b>r.s&&b<r.s+r.l);if(!s.length)return toast('Put the playhead inside the selected region first');s.forEach(({t,r})=>splitAt(t,r,b));commit()},
 loop(){const s=selR();if(!s.length)return;const on=!s[0].r.loop;s.forEach(({t,r})=>{if(on){r.loop=true;if(Math.abs(r.l-r.c)<.01){const nx=Math.min(...t.regions.filter(q=>q!=r&&q.s>=r.s+r.c-.01).map(q=>q.s),r.s+r.c*4);r.l=Math.max(r.c,nx-r.s)}}else{r.loop=false;r.l=Math.min(r.l,r.c)}});commit()},
 join(){const s=selR();if(s.length<2)return toast('Select two or more regions on one track');const t=s[0].t;if(!s.every(q=>q.t==t&&q.r.notes))return toast('Join works on note regions of one track. Use Bounce in place for audio');const a=Math.min(...s.map(q=>q.r.s)),z=Math.max(...s.map(q=>q.r.s+q.r.l)),ns=s.flatMap(({r})=>regionNotes(r).map(n=>({...n,s:n.s+r.s-a}))).sort((x,y)=>x.s-y.s),n=mkRegion(s[0].r.name,a,z-a,ns);t.regions=t.regions.filter(r=>!S.sel.has(r.id));t.regions.push(n);S.sel=new Set([n.id]);commit()},
 muteT(){const t=selT();if(t){t.mute=!t.mute;commit()}},soloT(){const t=selT();if(t){t.solo=!t.solo;commit()}},
 new(){sure('Start a new project?','Your current project will be replaced. Save it first if you want to keep it.','New project',()=>openProject(newProject()))},
 open(){pick('.overtone,.json',f=>importFiles(f),false)},save(){flushT();saveFile(P.name+'.overtone',projectBytes());toast('Project saved')},import(){pick(AUD+',.mid,.midi',f=>importFiles(f,snapBar(S.play)))},
 export(){exportDlg()},help(){dialog('Keyboard shortcuts',el('div',{class:'keys'},...[['Play or stop','space'],['Record','R'],['Go to start','return'],['Cycle','C'],['Metronome','K'],['Move one bar',', .'],['Undo, redo','⌘Z ⇧⌘Z'],['Copy, cut, paste','⌘C ⌘X ⌘V'],['Duplicate','⌘D'],['Split at playhead','⌘T'],['Join regions','⌘J'],['Loop region','L'],['Quantize notes','Q'],['Delete','⌫'],['Mute track, solo track','M S'],['Automation','A'],['Editor','E'],['Mixer','X'],['Sound','B'],['Loop browser','O'],['Musical typing','⌘K'],['Studio, tracker','⌘1 ⌘2'],['Export','⌘B'],['Zoom timeline','⌘ scroll']].map(([a,b])=>el('div',{},a,el('kbd',{},b)))),[['Close',null,1]],true)},
 bar(d){S.play=Math.max(0,snapBar(curPos()+(d>0?barLen():-.01-(E.on?barLen()*.3:0))));if(E.on)startPlay(S.play);if(X(S.play)<0||X(S.play)>$('#canv').clientWidth)S.x=Math.max(0,S.play-4);dirty=true},
 master(v){P.master.vol=clamp(v,-60,6);live();const i=document.querySelector('.mv input');if(i){i.value=P.master.vol;i.style.setProperty('--p',(P.master.vol+60)/66*100+'%')}autosave()}
};
/* ---------- export ---------- */
function exportDlg(){flushT();const z=endBeat();if(!z)return toast('Add some music to the timeline before exporting');const o={what:'mix',range:P.cycle.on?'cycle':'all',bits:'24'},opt=(n,v,t,d)=>{const i=el('input',{type:'radio',name:n,value:v,onchange:()=>o[n]=v});i.checked=o[n]==v;return el('label',{class:'opt'},i,el('span',{},t,d?el('small',{},d):null))};
  dialog('Export',el('div',{},opt('what','mix','Stereo mix','One WAV file with every effect'),opt('what','stems','Separate tracks','A zip with one WAV per track, for mixing in Logic or elsewhere'),opt('what','midi','MIDI file','Notes only, for any music app'),el('div',{class:'row',style:'margin-top:10px'},el('span',{},'Range'),sel([['all','Whole song'],['cycle','Cycle range']],o.range,v=>o.range=v,'Range')),el('div',{class:'row'},el('span',{},'WAV quality'),sel([['16','16-bit'],['24','24-bit']],o.bits,v=>o.bits=v,'WAV quality'))),[['Cancel'],['Export',()=>doExport(o),1]])}
function toWav(b,bits){const ch=bufCh(b);let m=0;ch.forEach(d=>{for(const v of d){const a=Math.abs(v);if(a>m)m=a}});if(m>.999)ch.forEach((d,i)=>ch[i]=d.map(v=>v*.999/m));return wavBytes(ch,b.sampleRate,+bits)}
async function doExport(o){if(E.on)stopPlay();try{const a=o.range=='cycle'&&P.cycle.b>P.cycle.a?P.cycle.a:0,z=o.range=='cycle'&&P.cycle.b>P.cycle.a?P.cycle.b:endBeat();if(o.what=='midi'){saveFile(P.name+'.mid',midiWrite(P),'audio/midi');return toast('MIDI exported')}toast('Exporting. This can take a moment');await new Promise(r=>setTimeout(r,60));
  if(o.what=='mix'){saveFile(P.name+'.wav',toWav(await renderStudio(P,a,z,{tail:3}),o.bits),'audio/wav')}else{const fs=[];let i=1;for(const t of P.tracks){if(!t.regions.length)continue;toast('Exporting '+t.name);fs.push({name:String(i++).padStart(2,'0')+' '+t.name.replace(/[^\p{L}\p{N} ._-]/gu,'')+'.wav',data:toWav(await renderStudio(P,a,z,{ids:[t.id],tail:3,dry:true}),o.bits)})}saveFile(P.name+' tracks.zip',zip(fs),'application/zip')}toast('Export finished')}catch(e){console.error(e);toast('Export failed: '+e.message)}}
/* ---------- keyboard ---------- */
const lastCmd={};function run(c,src,a){const n=performance.now();if(src=='menu'&&lastCmd[c]&&n-lastCmd[c]<250)return;lastCmd[c]=n;CM[c](a)}
addEventListener('keydown',e=>{const k=e.key.length==1?e.key.toLowerCase():e.key,mod=e.metaKey||e.ctrlKey,ae=document.activeElement,ty=ae&&(ae.tagName=='INPUT'&&ae.type!='range'&&ae.type!='radio'||ae.tagName=='SELECT');
  if($('#modal').classList.contains('on')){if(k=='Escape')closeDlg();return}if(document.querySelector('.menu')){const b=[...document.querySelectorAll('.menu button')],i=b.indexOf(ae);if(k=='Escape')closeMenu();else if(k=='ArrowDown'||k=='ArrowUp'){e.preventDefault();b[(i+(k=='ArrowDown'?1:b.length-1))%b.length].focus()}return}
  if(ty){if(k=='Escape'||k=='Enter'){ae.blur();e.preventDefault()}return}
  if(mod){const m={z:e.shiftKey?'redo':'undo',s:'save',o:'open',i:'import',b:'export',k:'keyboard',n:'new',1:'studio',2:'tracker'}[k];if(m){e.preventDefault();return run(m)}}
  if(S.kbd&&!mod&&!e.altKey){if(S.view=='studio'&&(k=='z'||k=='x')){S.oct=clamp(S.oct+(k=='x'?1:-1),0,8);drawKeys();e.preventDefault();return}if(KM[k]!=null&&!e.shiftKey){e.preventDefault();if(!e.repeat&&!kdown.has(k)){const p=clamp((S.oct+1)*12+KM[k],0,127);kdown.set(k,p);noteOn(p)}return}}
  if(k=='Escape'){S.kbd?CM.keyboard():(S.sel.clear(),PR.sel.clear(),render());e.preventDefault();return}if(k=='?')return CM.help();
  if(ae&&ae!=document.body&&(k=='Enter'||k==' '||k=='Tab')&&ae.matches('button')&&ae.matches(':focus-visible'))return;
  if(S.view=='tracker'){if(trkKey(e))e.preventDefault();return}
  if(mod){const m={c:'copy',x:'cut',v:'paste',d:'duplicate',a:'all',t:'split',j:'join',Backspace:'deltrack'}[k];if(m){e.preventDefault();run(m)}return}
  const m={' ':'play',Enter:'start',r:'record',c:'cycle',k:'metro',l:'loop',a:'automation',e:'editor',x:'mixer',b:'sound',o:'loops',m:'muteT',s:'soloT',Backspace:'delete',Delete:'delete'}[k];if(m){e.preventDefault();if(!e.repeat)run(m);return}
  if(k==','||k=='.'){e.preventDefault();return CM.bar(k=='.'?1:-1)}if(k=='q'){const q=selR()[0];if(q&&q.r.notes)quantR(q.r,PR.snap||.25,1,PR.sel);return}
  const d={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[k];if(!d)return;e.preventDefault();const vert=k=='ArrowUp'||k=='ArrowDown';if(PR.sel.size&&S.bot&&S.tab=='edit'){PR.sel.forEach(n=>{if(vert)n.p=clamp(n.p-d*(e.shiftKey?12:1),0,127);else n.s=Math.max(0,n.s+d*(PR.snap||.05))});return commit()}
  if(vert){const i=P.tracks.indexOf(selT())+d;if(P.tracks[i]){S.trk=P.tracks[i].id;const y=i*S.th,h=$('#canv').clientHeight-RUL;if(y<S.y)S.y=y;if(y+S.th>S.y+h)S.y=y+S.th-h;render()}}else{const s=selR();if(!s.length)return CM.bar(d);const v=Math.max(d*(S.snap||.05),-Math.min(...s.map(q=>q.r.s)));s.forEach(q=>q.r.s+=v);commit()}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(kdown.has(k)){noteOff(kdown.get(k));kdown.delete(k)}});
addEventListener('blur',()=>{kdown.forEach(p=>noteOff(p));kdown.clear()});
/* ---------- draw loop ---------- */
function render(){if(!P)return;renderTop();$('#studio').classList.toggle('on',S.view=='studio');$('#tracker').classList.toggle('on',S.view=='tracker');if(S.view=='studio'){renderHeads();renderBar();renderInsp();renderLoops();renderBot()}else renderTr();dirty=true}
let lastP='',lastS='';
function frame(){requestAnimationFrame(frame);if(!P)return;const st=S.view=='studio',b=st?curPos():E.on?E.pos():0,bl=st?barLen():4,q=b+1e-6,ps=`${Math.floor(q/bl)+1} ${Math.floor(q%bl)+1} ${Math.floor(q%1*4)+1}`;if(ps!=lastP||!$('#pos').dataset.r){lastP=ps;$('#pos').textContent=ps;$('#pos').dataset.r=1}const s=b*60/P.bpm,cs=Math.floor(s/60)+':'+(s%60<9.95?'0':'')+Math.min(59.9,s%60).toFixed(1);$('#clk').textContent=cs;
  if(st){if(E.on&&!S.marq){const w=$('#canv').clientWidth,x=X(b);if(x>w*.96||x<0&&!E.lookBack)S.x=Math.max(0,b-w/S.ppb*.06)}if(dirty||E.on){dirty=false;drawArr();if(S.bot&&S.tab=='edit'){drawRoll();drawSteps();drawAudio()}}drawMeters()}else{trkHeads();drawScopes();drawMeters()}}
addEventListener('resize',()=>{dirty=true;renderPanes()});
addEventListener('pagehide',()=>saveNow());
/* bridge used by the Mac app: menus, Touch Bar and MIDI keyboards */
window.otCmd=(c,a)=>{const f=document.activeElement;if((c=='undo'||c=='redo')&&f&&f.tagName=='INPUT'&&f.type!='range'){document.execCommand(c);return}if(CM[c])run(c,'menu',a)};window.otMidi=(a,b,c)=>midiIn(a,b,c);window.otToast=toast;
window.otState=()=>P?JSON.stringify({play:E.on,rec:!!S.rec,cycle:P.cycle.on,metro:P.metro,vol:P.master.vol,view:S.view}):'{}';
(async()=>{const s=await loadSaved();P=newProject();if(s&&s.tracks&&s.trk){openProject(s);toast('Welcome back. Your last session is open')}else openProject(demoProject());frame()})();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&E.ctx&&E.on&&E.ctx.state!='running')E.ctx.resume()});
