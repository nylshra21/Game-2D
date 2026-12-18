(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
const W=960,H=540;
const images={tiles:new Image(),chars:new Image(),bg:new Image()};
images.tiles.src='assets/kenney-tiles.png';images.chars.src='assets/kenney-characters.png';images.bg.src='assets/kenney-backgrounds.png';
function sprite(sheet,id,x,y,w=36,h=36,flip=false,alpha=1){const im=images[sheet];if(!im.complete||!im.naturalWidth)return;let size=sheet==='tiles'?18:24,cols=sheet==='tiles'?20:sheet==='chars'?9:8,step=size+1,sx=(id%cols)*step,sy=Math.floor(id/cols)*step;ctx.save();ctx.globalAlpha=alpha;if(flip){ctx.translate(x+w,y);ctx.scale(-1,1);ctx.drawImage(im,sx,sy,size,size,0,0,w,h)}else ctx.drawImage(im,sx,sy,size,size,x,y,w,h);ctx.restore()}
const storage={get(k,d){try{return JSON.parse(localStorage.getItem('hq_verified_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('hq_verified_'+k,JSON.stringify(v))}catch{}}};
let mode='intro',keys={},camera=0,worldWidth=5900,platforms=[],ladders=[],ropes=[],bridges=[],water=[],trees=[],decor=[],hazards=[],enemies=[],quests=[],coinsOnMap=[],pipes=[],checkpoints=[],done=storage.get('quests',[]),coins=storage.get('coins',0),hearts=3,shield=0,nearest=null,nearPipe=null,nearCheckpoint=null,last=0,clock=0,toastTime=0,jumpPressed=false,soundOn=true,audio=null,musicTimer=null,musicStep=0,musicGain=null,checkpoint={x:60,y:420};
const hero={x:65,y:360,w:24,h:30,vx:0,vy:0,ground:false,climb:null,face:1,inv:0,anim:0,coyote:0,jumpBuffer:0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');toastTime=1.8}
function audioCtx(){if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();return audio}
function tone(freq,duration=.12,type='sine',volume=.035,when=0){if(!soundOn)return;try{const a=audioCtx(),o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(freq,a.currentTime+when);g.gain.setValueAtTime(.0001,a.currentTime+when);g.gain.exponentialRampToValueAtTime(volume,a.currentTime+when+.015);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+when+duration);o.connect(g);g.connect(a.destination);o.start(a.currentTime+when);o.stop(a.currentTime+when+duration+.03)}catch{}}
function effect(kind){const seq={jump:[[440,.08],[620,.09]],land:[[180,.05]],coin:[[880,.08],[1175,.12]],rescue:[[523,.12],[659,.12],[784,.2]],hurt:[[180,.16]],warp:[[330,.08],[660,.12],[990,.15]],water:[[250,.13]],item:[[660,.08],[880,.12]]};(seq[kind]||[]).forEach((n,i)=>tone(n[0],n[1],'triangle',.04,i*.075))}
function startMusic(){if(!soundOn||musicTimer)return;try{audioCtx();const notes=[392,494,587,494,440,523,659,523,392,494,587,784,659,587,494,440];musicTimer=setInterval(()=>{if(mode==='play'){tone(notes[musicStep%notes.length],.32,'sine',.012);if(musicStep%4===0)tone(notes[musicStep%notes.length]/2,.42,'triangle',.009,.02);musicStep++}},360)}catch{}}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null}}
function updateHud(){ $('rescued').textContent=String(quests.filter(q=>q.type==='person'&&done.includes(q.id)).length).padStart(2,'0')+' / 15';$('supplies').textContent=String(quests.filter(q=>q.type==='item'&&done.includes(q.id)).length).padStart(2,'0')+' / 15';$('coins').textContent=String(coins).padStart(3,'0');$('lives').textContent=hearts>0?'♥ '.repeat(hearts).trim():'—';const q=quests.find(q=>!done.includes(q.id));$('objectiveText').textContent=q?(q.type==='person'?'Temukan: ':'Cari: ')+q.name:'Semua 30 quest selesai — kerajaan pulih!'}
function addPlatform(x,y,w,h,kind='grass',oneWay=false){platforms.push({x,y,w,h,kind,oneWay})}
function addLadder(x,top,bottom,type='ladder'){(type==='rope'?ropes:ladders).push({x,top,bottom,type})}
function buildWorld(){
 platforms=[];ladders=[];ropes=[];bridges=[];water=[];trees=[];decor=[];hazards=[];enemies=[];quests=[];coinsOnMap=[];pipes=[];checkpoints=[];worldWidth=5900;camera=0;
 hero.x=60;hero.y=380;hero.vx=hero.vy=0;hero.ground=false;hero.climb=null;hero.inv=1.1;hero.coyote=0;hero.jumpBuffer=0;jumpPressed=false;checkpoint={x:60,y:420};
 // One continuous terrain body; only marked water channels interrupt the walkable ground.
 const waterCuts=[900,1670,2440,3210,3980,4750,5520];let groundStart=0;for(const wx of waterCuts){addPlatform(groundStart,420,wx-groundStart,120,'ground',false);groundStart=wx+72;}addPlatform(groundStart,420,worldWidth-groundStart,120,'ground',false);
 const ledges=[
  {x:250,y:340,w:170,k:'wood'}, {x:620,y:305,w:190,k:'grass'}, {x:1030,y:345,w:175,k:'wood'},
  {x:1400,y:290,w:190,k:'grass'}, {x:1790,y:335,w:175,k:'red'}, {x:2160,y:285,w:190,k:'grass'},
  {x:2560,y:340,w:175,k:'wood'}, {x:2930,y:295,w:190,k:'grass'}, {x:3330,y:345,w:175,k:'red'},
  {x:3700,y:290,w:190,k:'grass'}, {x:4100,y:340,w:175,k:'wood'}, {x:4470,y:285,w:190,k:'grass'},
  {x:4870,y:335,w:175,k:'wood'}, {x:5270,y:295,w:190,k:'grass'}
 ];
 for(const l of ledges){addPlatform(l.x,l.y,l.w,18,l.k);addLadder(l.x+12,l.y,420);}
 // Stepping stones and high clouds are always reachable from a ladder or bridge.
 const clouds=[[760,245,118],[1640,235,118],[2410,230,118],[3180,235,118],[3940,230,118],[4700,235,118],[5480,230,118]];
 for(const [x,y,w] of clouds){addPlatform(x,y,w,18,'cloud',true);addLadder(x+10,y,420)}
 // Sea crossings have no bridge. Players climb to cloud stepping-stones, then jump across.
 bridges=[];
 for(const wx of waterCuts){
   addPlatform(wx-24,286,112,18,'cloud',true);
   addLadder(wx-18,286,420,'ladder');
   addLadder(wx+48,286,420,'rope');
 }
 // Additional climbing ropes connect elevated routes.
 for(const [x,top,bottom] of [[1735,253,420],[2505,248,420],[3275,253,420],[4035,248,420],[4795,253,420],[5575,248,420]])addLadder(x,top,bottom,'rope');
 // Water channels are animated, damaging obstacles; narrow rope bridges cross some channels.
 for(const x of waterCuts)water.push({x,y:420,w:72,h:120,phase:Math.random()*6});
 // A few short spike strips are separate, visible jump challenges.
 for(const x of [430,500,760,1190,1320,1580,2070,2310,2840,3070,3600,3840,4370,4610,5140,5380])hazards.push({x,y:402,w:30,h:18});
 // Trees are made from Kenney trunk/foliage tiles and spaced away from climbable surfaces.
 for(const x of [70,700,1470,2240,3010,3780,4550,5320])trees.push({x,y:420});
 // Pipes have a real paired warp destination and are accessible at ground level.
 pipes=[{x:1120,y:366,w:54,h:54,to:1,label:'CLOUD MEADOW'},{x:4140,y:366,w:54,h:54,to:0,label:'FOREST PATH'}];
 checkpoints=[{x:1410,y:290,active:false},{x:2940,y:295,active:false},{x:4480,y:285,active:false}];
 // Dedicated safe landing platform for Danu in the final area.
 addPlatform(5600,360,190,18,'grass');
 addLadder(5615,360,420,'ladder');
 // Enemies patrol only on safe ground sections.
 for(let i=0;i<16;i++){let x=300+i*350;if(waterCuts.some(wx=>x>wx-28&&x<wx+100))continue;enemies.push({x,y:385,w:25,h:29,min:x-45,max:x+45,vx:i%2?48:-50,sprite:[11,12,24,26][i%4],anim:0,alive:true})}
 const people=['Mira si penjahit','Bimo si penjaga kebun','Nara si penjelajah','Tomo si pembuat roti','Lumi si peneliti','Kakek Ranu','Piko si pengantar','Sera si pelukis','Danu si nelayan','Momo si penemu','Ari si penjaga mercusuar','Kiki si pemusik','Nino si petani','Rara si perawat','Edo si pembuat kapal'];
 const items=['Kunci gerbang','Kristal cahaya','Jamur obat','Peta kuno','Roti persediaan','Botol air','Perkakas','Batu energi','Benih ajaib','Kain hangat','Kompas','Obor','Tali panjat','Lencana kerajaan','Buku catatan'];
 const charIds=[4,6,9,0,2,4,6,9,0,2,4,6,9,0,2],itemIds=[27,67,128,146,7,151,64,67,126,129,65,66,71,10,30];
 // Every quest is pinned to a verified top surface. No floating unreachable NPCs.
 const surfaces=[
  [160,420],[335,420],[680,305],[810,245],[1110,420],[1480,290],[1710,235],[1870,335],[2240,285],[2480,230],
  [2630,420],[3000,295],[3250,235],[3400,345],[3770,290],[4010,230],[5660,360],[4540,285],[4770,235],[4940,335],
  [5310,295],[5550,230],[5700,420],[840,420],[1290,420],[2060,420],[2820,420],[3590,420],[4360,420],[5130,420]
 ];
 for(let i=0;i<30;i++){const [x,surface]=surfaces[i],type=i%2===0?'person':'item',n=Math.floor(i/2);quests.push({id:(type==='person'?'p':'i')+n,type,name:type==='person'?people[n]:items[n],x,y:surface-(type==='person'?14:13),sprite:type==='person'?charIds[n]:itemIds[n]})}
 for(const x of [280,315,350,660,695,730,1440,1475,1510,2200,2235,2270,2970,3005,3040,3740,3775,3810,4510,4545,4580])coinsOnMap.push({x,y:370-(x%3)*6,taken:false,bob:Math.random()*6});
}
function doneCount(type){return quests.filter(q=>q.type===type&&done.includes(q.id)).length}
function renderQuestList(){const el=$('questList');el.innerHTML='';quests.forEach((q,i)=>{const d=document.createElement('div');d.className='quest-row'+(done.includes(q.id)?' done':'');d.textContent=(done.includes(q.id)?'✓ ':String(i+1).padStart(2,'0')+' ')+(q.type==='person'?'♥ ':'◆ ')+q.name;el.appendChild(d)});$('peopleCount').textContent=doneCount('person')+' / 15 PENDUDUK';$('itemCount').textContent=doneCount('item')+' / 15 BARANG'}
function nearbyQuest(){let found=null,best=38;for(const q of quests){if(done.includes(q.id))continue;const d=Math.hypot(hero.x+hero.w/2-q.x,hero.y+hero.h/2-q.y);if(d<best){best=d;found=q}}return found}
function interact(){if(nearPipe){const p=pipes[nearPipe.index],dest=pipes[p.to];hero.x=dest.x+dest.w+8;hero.y=dest.y+dest.h-hero.h;hero.vx=hero.vy=0;hero.climb=null;camera=clamp(hero.x-W*.38,0,worldWidth-W);toast('PINTU PIPA: '+dest.label);effect('warp');nearPipe=null;return}if(!nearest)return;done.push(nearest.id);storage.set('quests',done);if(nearest.type==='person'){toast(nearest.name+' berhasil diselamatkan!');effect('rescue')}else{coins+=3;storage.set('coins',coins);toast(nearest.name+' ditemukan · +3 koin');effect('item')}updateHud();renderQuestList();if(doneCount('person')===15&&doneCount('item')===15){mode='complete';stopMusic();$('overlay').hidden=false;$('intro').hidden=true;$('message').hidden=true;$('questPanel').hidden=true;$('result').hidden=false;$('resultTitle').textContent='SELAMAT! SEMUA PENDUDUK DITEMUKAN!';$('resultText').textContent='Kamu berhasil menemukan 15 penduduk yang hilang dan mengumpulkan 15 barang penting. Kerajaan kembali aman! Tekan MAIN LAGI untuk memulai petualangan dari awal.'}}
function resolveX(dx){hero.x+=dx;for(const p of platforms){if(p.oneWay)continue;const hit=hero.x+hero.w>p.x&&hero.x<p.x+p.w&&hero.y+hero.h>p.y+1&&hero.y<p.y+p.h-1;if(hit){if(dx>0)hero.x=p.x-hero.w;else if(dx<0)hero.x=p.x+p.w;hero.vx=0}}}
function resolveY(oldBottom,oldTop,dy){hero.ground=false;for(const p of platforms){if(hero.x+hero.w<=p.x+2||hero.x>=p.x+p.w-2)continue;if(p.oneWay){if(dy>=0&&oldBottom<=p.y+7&&hero.y+hero.h>=p.y){hero.y=p.y-hero.h;hero.vy=0;hero.ground=true}continue}if(hero.y+hero.h>p.y&&hero.y<p.y+p.h){if(dy>0&&oldBottom<=p.y+10){hero.y=p.y-hero.h;hero.vy=0;hero.ground=true}else if(dy<0&&oldTop>=p.y+p.h-8){hero.y=p.y+p.h;hero.vy=0}}}}
function activeClimbable(){const cx=hero.x+hero.w/2,cy=hero.y+hero.h/2;for(const l of [...ladders,...ropes])if(Math.abs(cx-l.x)<18&&cy+hero.h/2>=l.top-12&&cy-hero.h/2<=l.bottom+12)return l;return null}
function hurt(){if(hero.inv>0)return;if(shield){shield=0;hero.inv=1.2;toast('Perisai menyelamatkanmu!');return}hearts--;hero.inv=1.3;hero.vy=-260;hero.vx=-hero.face*100;updateHud();effect('hurt');if(hearts<=0){mode='dead';stopMusic();$('overlay').hidden=false;$('intro').hidden=true;$('result').hidden=false;$('resultTitle').textContent='COBA LAGI, PETUALANG!';$('resultText').textContent='Kamu kehabisan hati. Quest yang selesai tetap tersimpan.';$('restartBtn').textContent='LANJUTKAN PETUALANGAN'}}
function update(dt){clock+=dt;hero.anim+=dt*11;if(hero.inv>0)hero.inv-=dt;const left=keys.left||keys.a||keys.ArrowLeft,right=keys.right||keys.d||keys.ArrowRight,up=keys.up||keys.w||keys.ArrowUp,down=keys.down||keys.s||keys.ArrowDown;let dir=(right?1:0)-(left?1:0);if(dir)hero.face=dir;
 // Jump is edge-triggered: one key press = one jump, never a repeated auto-jump while held.
 if(jumpPressed){hero.jumpBuffer=.13;jumpPressed=false}else hero.jumpBuffer=Math.max(0,hero.jumpBuffer-dt);
 if(hero.ground)hero.coyote=.11;else hero.coyote=Math.max(0,hero.coyote-dt);
 let ladder=activeClimbable();if(ladder&&(up||down)){hero.jumpBuffer=0;hero.climb=ladder;hero.vx=0;hero.vy=0;hero.x=ladder.x-hero.w/2;hero.y+=((down?1:0)-(up?1:0))*145*dt;if(hero.y+hero.h<=ladder.top){hero.y=ladder.top-hero.h;hero.climb=null;hero.ground=true}else if(hero.y+hero.h>=ladder.bottom){hero.y=ladder.bottom-hero.h;hero.climb=null;hero.ground=true}}
 else if(hero.climb&&!ladder){hero.climb=null}if(hero.climb&&dir&&!up&&!down){hero.climb=null}
 if(!hero.climb){hero.vx+=(dir*680-hero.vx)*Math.min(1,dt*10);if(!dir)hero.vx*=Math.pow(.015,dt);hero.vx=clamp(hero.vx,-245,245);if(hero.jumpBuffer>0&&hero.coyote>0){hero.vy=-590;hero.ground=false;hero.coyote=0;hero.jumpBuffer=0;effect('jump')}const oldBottom=hero.y+hero.h,oldTop=hero.y;hero.vy=clamp(hero.vy+1450*dt,-900,850);resolveX(hero.vx*dt);hero.y+=hero.vy*dt;resolveY(oldBottom,oldTop,hero.vy*dt)}else{hero.vx=0;hero.ground=false;hero.vy=0}
 // Water, spikes, and enemies are damaging. Falling returns to the last safe checkpoint.
 for(const w of water){if(hero.x+hero.w>w.x+5&&hero.x<w.x+w.w-5&&hero.y+hero.h>w.y+8&&hero.y<w.y+w.h){hurt();hero.x=checkpoint.x;hero.y=checkpoint.y-hero.h;hero.vx=hero.vy=0;hero.climb=null;break}}
 for(const h of hazards)if(hero.x+hero.w>h.x+3&&hero.x<h.x+h.w-3&&hero.y+hero.h>h.y+3&&hero.y<h.y+h.h)hurt();
 for(const e of enemies){if(!e.alive)continue;e.anim+=dt*8;e.x+=e.vx*dt;if(e.x<e.min||e.x>e.max)e.vx*=-1;if(hero.x+hero.w>e.x+3&&hero.x<e.x+e.w-3&&hero.y+hero.h>e.y+4&&hero.y<e.y+e.h){if(hero.vy>30&&hero.y+hero.h-e.y<16){e.alive=false;hero.vy=-320;coins++;storage.set('coins',coins);updateHud();effect('coin')}else hurt()}}
 for(const c of coinsOnMap){c.bob+=dt;if(!c.taken&&Math.hypot(hero.x+hero.w/2-c.x,hero.y+hero.h/2-(c.y+Math.sin(c.bob*4)*3))<25){c.taken=true;coins++;storage.set('coins',coins);updateHud();effect('coin')}}
 if(hero.y>H+70){hurt();hero.x=checkpoint.x;hero.y=checkpoint.y-hero.h;hero.vx=hero.vy=0;hero.climb=null}
 nearest=nearbyQuest();nearPipe=null;for(let i=0;i<pipes.length;i++){const p=pipes[i];if(Math.hypot(hero.x+hero.w/2-(p.x+p.w/2),hero.y+hero.h/2-(p.y+p.h/2))<64){nearPipe={index:i};break}}
 const interaction=$('interaction');if(nearPipe){interaction.hidden=false;$('interactionText').textContent='MASUK PIPA · '+pipes[nearPipe.index].label}else if(nearest){interaction.hidden=false;$('interactionText').textContent=(nearest.type==='person'?'BANTU ':'AMBIL ')+nearest.name}else interaction.hidden=true;
 for(const c of checkpoints)if(Math.abs(hero.x-c.x)<30&&hero.ground){checkpoint={x:c.x,y:c.y};c.active=true}
 camera=clamp(hero.x-W*.38,0,worldWidth-W);if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show')}
}
function drawCloud(x,y,w){const count=Math.max(2,Math.round(w/36));for(let i=0;i<count;i++){const id=i===0?153:i===count-1?155:154;sprite('tiles',id,x+i*36,y,36,30)}}
function drawGround(p){const sx=Math.round(p.x-camera),n=Math.ceil(p.w/36);if(p.kind==='ground'){ctx.save();ctx.beginPath();ctx.rect(sx,p.y,p.w,p.h);ctx.clip();ctx.fillStyle='#c9845d';ctx.fillRect(sx,p.y,p.w,p.h);for(let y=p.y+24;y<H;y+=36)for(let x=0;x<n;x++)sprite('tiles',[40,41,42,43][(x+Math.floor(y/36))%4],sx+x*36,y,36,36);for(let x=0;x<n;x++)sprite('tiles',x===0?0:x===n-1?2:1,sx+x*36,p.y-1,36,36);ctx.restore();return}
 if(p.kind==='cloud'){drawCloud(sx,p.y-5,p.w);return}if(p.kind==='ropebridge')return;if(p.kind==='wood'){ctx.fillStyle='#704a4b';ctx.fillRect(sx,p.y,p.w,20);for(let x=0;x<n;x++)sprite('tiles',x===0?46:x===n-1?48:47,sx+x*36,p.y-1,36,25);return}if(p.kind==='red'){for(let x=0;x<n;x++)sprite('tiles',x===0?12:x===n-1?14:13,sx+x*36,p.y-1,36,25);return}if(p.kind==='ropebridge'){ctx.fillStyle='#80533f';ctx.fillRect(sx,p.y+6,p.w,8);for(let x=0;x<p.w;x+=24){ctx.fillStyle='#c78b5b';ctx.fillRect(sx+x+1,p.y+4,21,9);ctx.fillStyle='#8e5945';ctx.fillRect(sx+x+1,p.y+12,21,2)}return}const n2=Math.ceil(p.w/36);for(let i=0;i<n2;i++)sprite('tiles',i===0?0:i===n2-1?2:1,sx+i*36,p.y-1,36,36)}
function drawSky(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#dff7f3');g.addColorStop(.74,'#d2f0ec');g.addColorStop(1,'#b7dfe0');ctx.fillStyle=g;ctx.fillRect(0,0,W,H); // full clear sky: no terrain-colored background behind rope/cloud art
 for(let i=0;i<8;i++){let x=((i*165-camera*.12)%(W+190)+W+190)%(W+190)-95;sprite('bg',9,x,320,108,108,false,.38);sprite('bg',11,x+48,338,108,108,false,.3)}
 for(let i=0;i<8;i++){let x=((i*165-camera*.12)%(W+190)+W+190)%(W+190)-95;drawCloud(x,80+(i%3)*52,108)}
 for(let i=0;i<10;i++){let x=((i*118-camera*.08)%(W+140)+W+140)%(W+140)-70;ctx.fillStyle='#b7dfe0';ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(x,370,46,30,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-22,360,22,0,7);ctx.arc(x+2,350,28,0,7);ctx.arc(x+27,365,20,0,7);ctx.fill()}}
function drawLadder(l){const x=l.x-camera;for(let y=l.top;y<l.bottom;y+=36){sprite('tiles',71,x-9,y,36,36)}ctx.fillStyle='#5b3c3a';ctx.fillRect(x-10,l.top,3,l.bottom-l.top);ctx.fillRect(x+7,l.top,3,l.bottom-l.top)}
function drawRope(r){const x=r.x-camera;ctx.save();ctx.strokeStyle='#a56b45';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,r.top);ctx.lineTo(x,r.bottom);ctx.stroke();ctx.strokeStyle='#e6b879';ctx.lineWidth=1.5;for(let y=r.top+7;y<r.bottom;y+=13){ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x+4,y+3);ctx.stroke()}ctx.restore()}
function drawBridge(b){const x=b.x-camera;ctx.save();ctx.strokeStyle='#8a5a43';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,b.y-20);ctx.quadraticCurveTo(x+b.w/2,b.y+8,x+b.w,b.y-20);ctx.stroke();ctx.strokeStyle='#d3a06a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,b.y-25);ctx.quadraticCurveTo(x+b.w/2,b.y+2,x+b.w,b.y-25);ctx.stroke();for(let px=0;px<=b.w;px+=18){const yy=b.y-20+Math.sin(px/b.w*Math.PI)*28;ctx.strokeStyle='#986343';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+px,yy);ctx.lineTo(x+px,b.y+2);ctx.stroke();ctx.fillStyle='#c78b5b';ctx.fillRect(x+px-7,b.y-1,14,10)}ctx.restore()}
function drawWater(w){const x=w.x-camera;ctx.fillStyle='#34b9e9';ctx.fillRect(x,w.y,w.w,w.h);for(let px=0;px<w.w;px+=36)sprite('tiles',53,x+px,w.y-2+Math.sin(clock*3+px*.1)*2,36,36);for(let py=w.y+30;py<H;py+=36)for(let px=0;px<w.w;px+=36)sprite('tiles',54,x+px,py,36,36);ctx.fillStyle='#e8ffff55';for(let px=10;px<w.w;px+=36)ctx.fillRect(x+px,w.y+28+(px%3)*9,12,2)}
function drawTree(t){
 const x=Math.round(t.x-camera),g=t.y;
 // Kenney bark tile forms the trunk; a stepped canopy is drawn in the same green palette
 // so the silhouette reads as a complete tree instead of a stack of unrelated square tiles.
 sprite('tiles',116,x+46,g-118,24,118);
 ctx.save();
 ctx.lineJoin='miter';ctx.lineWidth=4;ctx.strokeStyle='#31545a';ctx.fillStyle='#239e6d';
 ctx.beginPath();
 ctx.moveTo(x+10,g-112);ctx.lineTo(x+10,g-135);ctx.lineTo(x+24,g-135);
 ctx.lineTo(x+24,g-153);ctx.lineTo(x+43,g-153);ctx.lineTo(x+43,g-166);
 ctx.lineTo(x+83,g-166);ctx.lineTo(x+83,g-153);ctx.lineTo(x+104,g-153);
 ctx.lineTo(x+104,g-136);ctx.lineTo(x+120,g-136);ctx.lineTo(x+120,g-113);
 ctx.lineTo(x+108,g-96);ctx.lineTo(x+25,g-96);ctx.closePath();ctx.fill();ctx.stroke();
 // Leaf highlights use small stepped patches, matching the Kenney greens.
 ctx.fillStyle='#42d58b';ctx.fillRect(x+31,g-146,30,10);ctx.fillRect(x+72,g-133,25,9);
 ctx.fillStyle='#16875f';ctx.fillRect(x+18,g-119,16,8);ctx.fillRect(x+91,g-119,17,8);
 ctx.fillStyle='#79e8a8';ctx.fillRect(x+48,g-158,13,5);
 // A couple of leaf pixels keep the canopy lively without clutter.
 ctx.fillStyle='#a0efbd';ctx.fillRect(x+34,g-128,4,4);ctx.fillRect(x+88,g-147,4,4);
 ctx.restore();
 // Ground shadow anchors the tree to the terrain.
 ctx.save();ctx.globalAlpha=.14;ctx.fillStyle='#254b50';ctx.beginPath();ctx.ellipse(x+65,g-1,43,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
}function drawPipe(p){const x=p.x-camera;sprite('tiles',115,x+9,p.y,36,54);sprite('tiles',115,x+9,p.y+30,36,36);sprite('tiles',115,x+9,p.y+60,36,36);ctx.fillStyle='#23495d';ctx.fillRect(x,p.y,54,12);ctx.fillStyle='#34c7f4';ctx.fillRect(x+3,p.y+2,48,5)}
function drawQuest(q){if(done.includes(q.id))return;const x=q.x-camera;if(q.type==='person'){sprite('chars',q.sprite,x-18,q.y-22,36,36);ctx.fillStyle='#fff2a4';ctx.font='bold 12px Nunito';ctx.textAlign='center';ctx.fillText('!',x,q.y-25)}else{sprite('tiles',q.sprite,x-13,q.y-13,26,26);ctx.fillStyle='#fff1a4';ctx.beginPath();ctx.arc(x,q.y-18+Math.sin(clock*4)*2,3,0,7);ctx.fill()}if(nearest===q){ctx.strokeStyle='#ffe18b';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.beginPath();ctx.ellipse(x,q.y,23,28,0,0,7);ctx.stroke();ctx.setLineDash([])}}
function draw(){ctx.clearRect(0,0,W,H);drawSky();for(const p of platforms)drawGround(p);for(const b of bridges)drawBridge(b);for(const l of ladders)drawLadder(l);for(const r of ropes)drawRope(r);for(const t of trees)drawTree(t);for(const w of water)drawWater(w);for(const p of pipes){drawPipe(p);ctx.fillStyle='#24485a';ctx.font='bold 8px Nunito';ctx.textAlign='center';ctx.fillText('WARP',p.x-camera+27,p.y-8)}for(const h of hazards){const x=h.x-camera;sprite('tiles',68,x,h.y,30,18)}for(const c of checkpoints){const x=c.x-camera;ctx.fillStyle='#70483d';ctx.fillRect(x,c.y-76,4,76);ctx.fillStyle=c.active?'#62d49b':'#ef795e';ctx.beginPath();ctx.moveTo(x+4,c.y-74);ctx.lineTo(x+32,c.y-64);ctx.lineTo(x+4,c.y-53);ctx.fill()}for(const c of coinsOnMap)if(!c.taken)sprite('tiles',151,c.x-camera-12,c.y-12+Math.sin(c.bob*4)*2,24,24);for(const q of quests)drawQuest(q);for(const e of enemies)if(e.alive)sprite('chars',e.sprite,e.x-camera-3,e.y-3+Math.sin(e.anim)*1.5,31,34,e.vx<0);const frame=Math.abs(hero.vx)>35||hero.climb?Math.floor(hero.anim/2)%2:0;if(hero.inv<=0||Math.floor(performance.now()/90)%2===0)sprite('chars',frame,hero.x-camera-5,hero.y-7,34,38,hero.face<0);if(shield){ctx.strokeStyle='#67d9ef';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(hero.x-camera+12,hero.y+15,25,28,0,0,7);ctx.stroke()}}
function loop(t){const dt=Math.min(.025,(t-(last||t))/1000);last=t;if(mode==='play')update(dt);draw();requestAnimationFrame(loop)}
function start(){done=storage.get('quests',[]);coins=storage.get('coins',0);hearts=3;jumpPressed=false;buildWorld();updateHud();renderQuestList();mode='play';$('overlay').hidden=true;last=performance.now();startMusic();tone(523,.1,'triangle',.025)}
$('startBtn').onclick=()=>{start();};$('resumeBtn').onclick=()=>{$('overlay').hidden=true;$('message').hidden=true;mode='play';last=performance.now();startMusic()};$('pauseBtn').onclick=()=>{if(mode!=='play')return;mode='pause';stopMusic();$('overlay').hidden=false;$('intro').hidden=true;$('result').hidden=true;$('questPanel').hidden=true;$('message').hidden=false;$('msgTitle').textContent='PETUALANGAN DIJEDA'};$('questBtn').onclick=()=>{if(mode!=='play')return;mode='journal';stopMusic();renderQuestList();$('overlay').hidden=false;$('intro').hidden=true;$('message').hidden=true;$('result').hidden=true;$('questPanel').hidden=false};$('closeQuest').onclick=()=>{$('overlay').hidden=true;$('questPanel').hidden=true;mode='play';last=performance.now();startMusic()};$('restartBtn').onclick=()=>{if(mode==='dead'){hearts=3;hero.x=checkpoint.x;hero.y=checkpoint.y-hero.h;hero.inv=2;mode='play';$('overlay').hidden=true;$('result').hidden=true;startMusic()}else{done=[];coins=0;storage.set('quests',done);storage.set('coins',0);start()}};
$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent=soundOn?'♫ SOUND ON':'♫ SOUND OFF';if(soundOn){startMusic();effect('coin')}else stopMusic()};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(!keys[k]&&(k==='w'||k===' '||k==='ArrowUp'))jumpPressed=true;keys[k]=true;if(k==='e'&&mode==='play')interact()});window.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();if(!keys[k]&&k==='jump')jumpPressed=true;keys[k]=true;if(k==='interact')interact()});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});
window.__HQ_DEBUG__=()=>({mode,hero:{x:hero.x,y:hero.y,vx:hero.vx,vy:hero.vy,ground:hero.ground,climb:!!hero.climb},camera,platforms:platforms.length,ladders:ladders.length,ropes:ropes.length,bridges:bridges.length,water:water.length,quests:quests.length,done:done.length,nearest:nearest?.id||null});buildWorld();updateHud();renderQuestList();$('overlay').hidden=false;$('intro').hidden=false;$('message').hidden=true;$('questPanel').hidden=true;$('result').hidden=true;requestAnimationFrame(loop);
})();
