const $=id=>document.getElementById(id),V=$('view'),ctx=V.getContext('2d'),pi=Math.PI,tau=pi*2;
const items=[
['Turquoise','32b9b6',8,2.5],['Carnelian','c24920',8,1.75],['Rose quartz','efb9ba',8,1.5],
['Lapis','244589',8,2.75],['Pearl','fff4de',8,2.25],['Amethyst','855399',8,2],
['Jade','719977',8,2],['Onyx','29272a',8,1.25],['Citrine','ecae42',8,2.25],
['Gold spacer','e7ae4b',4,1.5],['Silver spacer','c8cbd1',4,1],['Moonstone','cadae8',6,1.5]
];
const money=n=>'$'+n.toFixed(2),clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const tex=new Map();
function gem(k,seed=0){
 let key=k*10+seed;if(tex.has(key))return tex.get(key);
 let c=document.createElement('canvas'),n=128;c.width=c.height=n;let t=c.getContext('2d'),d=t.createImageData(n,n),rgb=items[k][1].match(/../g).map(x=>parseInt(x,16)),metal=k===9||k===10;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 let u=(x+.5)/64-1,v=(y+.5)/64-1,q=u*u+v*v;if(q>1)continue;
 let z=Math.sqrt(1-q),a=u*4+seed*6,b=v*5+seed,m=Math.sin(a+Math.sin(2*b+Math.sin(4*a)))+.55*Math.sin(b*3+Math.sin(6*a+b))+.2*Math.sin(13*b+6*a)+.1*Math.sin(a*39+b*27);
 let L=-.39*u-.62*v+.68*z,s=.49+.52*L+.17*q+(metal?0:m*(k===4?.025:.11)),gloss=150*Math.exp(-55*((u+.3)**2+(v+.4)**2))+95*Math.exp(-260*((u-.03)**2+(v+.54)**2))+48*Math.pow(1-z,2)+24*Math.exp(-75*(z-.32)**2);
 if(k===0||k===3){let line=Math.abs(m+.3);if(line<.10){s*=.43;gloss+=k===3?74:3}}
 if(metal){s=.77+.25*Math.sin(v*9+u*2)+.15*Math.sin(v*20+z*2);if(v>-.12&&v<.09)s*=.32;gloss+=80*Math.exp(-120*(v+.29)**2)}
 if(k===4||k===11)gloss+=35*Math.exp(-6*q);
 let i=(y*n+x)*4;
 for(let j=0;j<3;j++)d.data[i+j]=rgb[j]*s+gloss+(k===4?14*Math.sin(u*5+v*3+j):0);
 d.data[i+3]=Math.min(255,(1-q)*6500)
 }
 t.putImageData(d,0,0);tex.set(key,c);return c
}
let presets=[[0,0,4,9,1,2,1,9,4,0,0,4,9,1,8,1,9,4,0,0,4,9,1,2,1,9,4,0,9],[3,7,3,10,11,11,10,3,4,3,7,3,7,3,7,3,7,3,4,3,10,11,11,10,3,7,3],[2,4,2,5,9,4,9,5,2,4,2,4,2,4,2,4,2,4,2,5,9,4,9,5,2,4,2],[]];
let beads=presets[0].slice(),sel=0,mode='swap',past=[],future=[],yaw=0,tilt=.69,spin=false,apart=false,gap=0,points=[],drag=null,raf=0,last=0;
const total=()=>beads.reduce((n,i)=>n+items[i][2],0),cost=()=>18+beads.reduce((n,i)=>n+items[i][3],0);
let motion=null;
function arm(x,y,side,grip,W,H){
 const s=Math.min(W/485,H/360),base=side<0?W*.158:W*.842,by=H*.816;
 const chrome=['#303643','#929da9','#f9fbff','#adb5c1','#626c79','#dbe2ee','#535c68'];
 const steel=['#444c59','#f7fbff','#acb5c2','#747e8f','#495262','#bbc3ce','#262f39'];
 const dark=['#121621','#606979','#161e2a','#090d14'];
 const metal=(a,b,c,d,list=chrome)=>{
 let g=ctx.createLinearGradient(a,b,c,d);list.forEach((v,i)=>g.addColorStop(i/(list.length-1),v));return g
 };
 function box(a,b,w,h,r,color,edge='#252c38'){
 ctx.beginPath();ctx.roundRect(a,b,w,h,r);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.75;ctx.stroke()
 }
 function disc(a,b,r,color){
 ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fillStyle=color;ctx.fill()
 }
 function bolts(radius,n,size,offset=0){
 for(let i=0;i<n;i++){let a=offset+tau*i/n,u=radius*Math.cos(a),v=radius*Math.sin(a);
 disc(u,v+.55,size+.35,'#dce4ec');disc(u,v,size,'#111823');disc(u-.2,v-.3,size*.58,'#353e48')}
 }
 function motor(a,b,r){
 ctx.save();ctx.translate(a,b);
 disc(1,3,r+1,'#242a34');disc(0,0,r,metal(-r,-r*.48,r,r*.4));
 disc(0,0,r*.91,metal(-r,r*.3,r,-r*.64,steel));
 disc(0,0,r*.72,'#28303a');disc(0,0,r*.67,metal(0,-r,0,r));disc(0,0,r*.59,'#131923');
 bolts(.81*r,6,.085*r,.36);
 ctx.restore()
 }
 function cover(a,b,r){
 ctx.save();ctx.translate(a,b);disc(0,0,r+1,'#1f2733');disc(0,0,r,metal(-r,-r,r,r,steel));disc(0,0,r*.89,metal(-r,r,r,-r,['#535d6e','#b4becc','#676f7e']));bolts(r*.67,6,r*.135,.15);ctx.restore()
 }
 function link(a,b,c,d,w,drive){
 const L=Math.hypot(c-a,d-b);
 ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(d-b,c-a));
 box(-w/2,-w/2+2,L+w,w,w/2,'#252b35');
 box(-w/2,-w/2,L+w,w,w/2,metal(0,-w/2,0,w/2,steel));
 box(-w*.41,-w*.39,L+.82*w,w*.78,w*.39,metal(0,-w*.4,L,w*.4,['#66717e','#a9b3c1','#535c6d']),'#bcc6d3');
 if(drive&&L>42){
 let start=L*.18,len=L*.53;
 box(start,-w*.69,len,w*1.38,3,metal(0,-w*.69,0,w*.69));
 box(start+len*.57,-w*.71,len*.13,w*1.42,1,metal(0,-w*.7,0,w*.7,dark));
 box(start+len*.06,-w*.44,len*.32,w*.88,2,metal(0,-w*.44,0,w*.44,steel),'#8c94a1')
 }
 ctx.restore()
 }
 ctx.save();ctx.translate(base,by);ctx.scale(s,s);
 let tx=(x-base)/s,ty=(y-by)/s;
 // Keep the tool pointed inward and the two elbow assemblies outside the strand.
 let tool=side===1?pi-Math.atan2(ty,-tx+W*.24/s)*.81:Math.atan2(ty,tx+W*.24/s)*.81;
 let g=grip/s,reach=54+g,wx=tx-Math.cos(tool)*reach,wy=ty-Math.sin(tool)*reach;
 let D=Math.max(1,Math.hypot(wx,wy)),L=Math.max(H*.316/s,D*.509),bend=Math.sqrt(Math.max(0,L*L-D*D*.25));
 let ex=clamp(wx/2-side*wy*bend/D,(26*s-base)/s,(W-base)/s-26),ey=clamp(wy/2+side*wx*bend/D,25-by/s,(H-by)/s-28);
 ctx.shadowColor='#11182755';ctx.shadowBlur=7*s;ctx.shadowOffsetY=5*s;
 box(-39,38,78,18,4,metal(-39,37,39,56,steel));ctx.shadowColor='transparent';
 for(let i of [-33,-26,26,33])disc(i,46,2,'#141c26');
 box(-20,27,40,22,4,metal(-20,0,20,0,dark));box(-22,-2,44,43,5,metal(-22,0,22,0,steel));
 box(-11,12,22,16,4,metal(0,12,0,28,dark));box(-8,17,16,7,2,metal(0,17,0,24));
 motor(0,0,24);motor(ex,ey,22);link(ex,ey,wx,wy,18,true);
 link(0,0,ex,ey,22,false);cover(0,0,12);cover(ex,ey,11);
 motor(wx,wy,16);ctx.translate(wx,wy);ctx.rotate(tool);
 box(-5,-8,34,16,5,metal(0,-8,0,8,steel));cover(0,0,8);
 box(18,-12,11,24,2,metal(0,-12,0,12));box(29,-10,11,20,2,metal(0,-10,0,10,steel));box(40,-7,9,14,2,metal(0,-7,0,7,dark));
 box(47,-g-2,5,2*g+4,2,metal(47,0,52,0));
 for(let j of [-1,1]){
 box(49,j*g-2,reach-46,4,1.5,metal(0,j*g-2,0,j*g+2,dark));
 box(reach-4,j*g-2,7,4,1,'#42b7be')
 }
 ctx.restore()
}
const ease=t=>t*t*(3-2*t);
function stopMotion(){motion=null;$('build').textContent='▶ Assemble';draw()}
function beginMotion(index=-1,from=null){
 if(!beads.length)return;
 setSpin(false);apart=false;gap=0;$('spread').textContent='Take it apart';
 if(index<0){tilt=.48;yaw=0}
 motion={index,from,start:performance.now(),duration:index<0?620:930};
 $('build').textContent='Skip animation';animate()
}
$('build').onclick=()=>motion?stopMotion():beginMotion();
function robots(W,H){
 let m=motion,t=(performance.now()-m.start)/m.duration,step=m.index<0?Math.floor(t):m.index;
 if(step>=beads.length||m.index>=0&&t>=1){motion=null;$('build').textContent='▶ Assemble';return false}
 let f=t%1,p=points.find(b=>b.i===step),side=p.x<W/2?-1:1,home=side<0?W*.16:W*.84,sy=H*.22;
 let src=m.from||{x:home,y:sy},u=ease(clamp((f-.10)/.53,0,1)),lift=Math.sin(pi*u),x=src.x+(p.x-src.x)*u,y=src.y+(p.y-src.y)*u-lift*H*.085;
 let r=p.r*(1+.19*lift);
 for(let b of points)if(m.index<0?b.i<step:b.i!==step)ctx.drawImage(gem(b.k,b.i%5),b.x-b.r,b.y-b.r,b.r*2,b.r*2);
 for(let s of [-1,1]){
 let hx=s<0?W*.16:W*.84;
 ctx.fillStyle='#efe9e1';ctx.beginPath();ctx.arc(hx,sy,Math.min(W,H)*.065,0,tau);ctx.fill();
 if(s!==side)arm(hx,sy,s,p.r+2,W,H)
 }
 let ret=ease(clamp((f-.67)/.33,0,1));
 arm(x+(home-x)*ret,y+(sy-y)*ret,side,r+2+Math.abs(ret)*5,W,H);
 ctx.save();ctx.shadowColor='#39230e66';ctx.shadowBlur=5+lift*8;ctx.shadowOffsetY=3+lift*9;ctx.drawImage(gem(p.k,p.i%5),x-r,y-r,2*r,2*r);ctx.restore();
 ctx.fillStyle='#624536';ctx.textAlign='center';ctx.font='13px '+getComputedStyle(V).fontFamily;ctx.fillText(m.index<0?(step+1)+' / '+beads.length+'  ·  '+items[p.k][0]:items[p.k][0],W/2,H*.98);
 return true
}

function draw(){
 let W=V.clientWidth,H=V.clientHeight,dpr=Math.min(2,devicePixelRatio);
 if(V.width!==Math.round(W*dpr)||V.height!==Math.round(H*dpr)){V.width=Math.round(W*dpr);V.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 let sum=total(),circ=Math.max(118,sum),scale=Math.min(W*.399,H*.41/(Math.cos(tilt)+.155)),R=scale*(1+.07*gap),y0=H*.49;
 ctx.beginPath();ctx.ellipse(W/2,y0,R,R*Math.cos(tilt),0,0,tau);ctx.strokeStyle=gap>.5?'#eee8e2':'#cec2b7';ctx.lineWidth=1.4;ctx.stroke();
 if(!sum){ctx.font='17px '+getComputedStyle(V).fontFamily;ctx.textAlign='center';ctx.fillStyle='#805f4a';ctx.fillText('Choose your first bead',W/2,y0)}
 let pos=0;points=beads.map((k,i)=>{
 let mm=items[k][2],a=yaw+(pos+mm/2)*tau/circ;pos+=mm;
 let z=Math.cos(a)*Math.sin(tilt),r=scale*pi*mm/circ*(1-.22*gap);
 return {i,k,x:W/2+R*Math.sin(a),y:y0+R*Math.cos(a)*Math.cos(tilt),z,r}
 }).sort((a,b)=>a.z-b.z);
 if(motion&&robots(W,H))return;
 for(let {x,y,r} of points){let s=ctx.createRadialGradient(x+r*.14,y+r*.32,0,x+r*.14,y+r*.32,r*1.45);s.addColorStop(0,'#44241079');s.addColorStop(1,'#44241000');ctx.fillStyle=s;ctx.fillRect(x-1.5*r,y-1.5*r,3.3*r,3.5*r)}
 for(let {x,y,r,k,i} of points)ctx.drawImage(gem(k,i%5),x-r,y-r,2*r,2*r);
 let p=points.find(p=>p.i===sel);if(p){ctx.beginPath();ctx.arc(p.x,p.y,p.r+3,0,tau);ctx.strokeStyle='#764825';ctx.lineWidth=1.6;ctx.stroke()}
}
function tick(t){raf=0;let dt=Math.min(50,t-last);last=t;if(spin)yaw+=dt*.00045;gap+=clamp(Number(apart)-gap,-dt/500,dt/500);draw();if(motion||spin||gap!==Number(apart))animate()}
function animate(){if(!raf)raf=requestAnimationFrame(tick)}
function setSpin(val){spin=val;$('spin').textContent=spin?'Pause':'↻ Spin';animate()}
$('spin').onclick=()=>setSpin(!spin);
$('spread').onclick=()=>{apart=!apart;$('spread').textContent=apart?'Put it back together':'Take it apart';animate()};
$('reset').onclick=()=>{setSpin(false);yaw=0;tilt=.69;if(apart)$('spread').click();draw()};
V.onpointerdown=e=>{V.setPointerCapture(e.pointerId);setSpin(false);drag=[e.offsetX,e.offsetY,yaw,tilt]};
V.onpointermove=e=>{if(!drag)return;yaw=drag[2]+(e.offsetX-drag[0])*.009;tilt=clamp(drag[3]+(e.offsetY-drag[1])*.006,0,1.32);draw()};
V.onpointercancel=()=>drag=null;
V.onpointerup=e=>{if(!drag)return;if(Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])<6){let hit=points.slice().reverse().find(p=>Math.hypot(e.offsetX-p.x,e.offsetY-p.y)<p.r+4);if(hit)choose(hit.i)}drag=null};
for(let id of ['reset','spread','spin','show'])$(id).addEventListener('click',()=>{if(motion)stopMotion()},true);
V.addEventListener('pointerdown',()=>{if(motion)stopMotion()},true);
new ResizeObserver(draw).observe(V);
const snap=()=>({beads:beads.slice(),sel,size:$('size').value,preset:$('preset').selectedIndex});
function restore(s){if(s.size!==undefined)$('size').value=s.size;beads=s.beads;sel=s.sel;$('preset').selectedIndex=s.preset;mode=beads.length?'swap':'add';render()}
function edit(fn){past.push(snap());if(past.length>80)past.shift();future=[];fn();$('preset').selectedIndex=4;$('status').textContent='';render()}
$('undo').onclick=()=>{future.push(snap());restore(past.pop())};
$('redo').onclick=()=>{past.push(snap());restore(future.pop())};
let prevPreset=0;
$('preset').onchange=e=>{let i=e.target.selectedIndex;e.target.selectedIndex=prevPreset;past.push(snap());future=[];restore({beads:presets[i].slice(),sel:i===3?-1:0,preset:i});$('reset').click()};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function choose(i){sel=i;mode='swap';render()}
function move(i,j){let from=points.find(p=>p.i===i);if(j===i||j<0||j>=beads.length)return;edit(()=>{beads.splice(j,0,beads.splice(i,1)[0]);sel=j});if(!reduced())beginMotion(j,from)}
$('left').onclick=()=>move(sel,sel-1);$('right').onclick=()=>move(sel,sel+1);
$('dup').onclick=()=>edit(()=>{beads.splice(sel,0,beads[sel]);sel++});
$('remove').onclick=()=>edit(()=>{beads.splice(sel,1);sel=Math.min(sel,beads.length-1)});
for(let m of ['swap','add'])$(m).onclick=()=>{mode=m;render()};
items.forEach(([name,col,mm,price],i)=>{
 let btn=document.createElement('button');btn.innerHTML='<img alt="" src="'+gem(i).toDataURL()+'">'+name+'<small>'+mm+' mm · '+money(price)+'</small>';
 btn.onclick=()=>edit(()=>{if(mode==='add')beads.splice(++sel,0,i);else beads[sel]=i});
 let action=btn.onclick;btn.onclick=()=>{action();if(!reduced())beginMotion(sel)};$('palette').append(btn)
});
function estimate(){
 $('sharePattern').disabled=!beads.length;
 let n=beads.length,mm=total(),inside=Math.max(0,mm-pi*Math.max(0,...beads.map(i=>items[i][2])))/25.4,diff=$('size').valueAsNumber-inside,valid=$('size').validity.valid&&Number.isFinite(diff);
 $('length').textContent=n+' beads · ≈ '+inside.toFixed(2)+' in inside';
 $('price').textContent=money(cost());$('fit').className=valid&&Math.abs(diff)<.10?'good':'';
 $('fit').textContent=!valid?'Enter 4–12 inches in 0.05 in steps.':!n?'Select materials to start.':Math.abs(diff)<.10?'Close to target · Ashley to confirm fit':(diff>0?'Add':'Remove')+' about '+Math.round(Math.abs(diff)*25.4)+' mm of beads';
 $('show').disabled=!n||!valid;
}
$('size').oninput=estimate;
function render(){
 motion=null; $("build").textContent="▶ Assemble";$("build").disabled=!beads.length;
 prevPreset=$('preset').selectedIndex;
 let n=beads.length;if(!n)mode='add';
 $('swap').disabled=!n;$('undo').disabled=!past.length;$('redo').disabled=!future.length;
 $('left').disabled=sel<1;$('right').disabled=sel>=n-1;$('remove').disabled=!n;$('dup').disabled=!n||n>=64;
 for(let m of ['swap','add'])$(m).className=mode===m?'on':'';
 $('add').textContent=n?'Insert after':'Add beads';
 $('chosen').textContent=n?'Bead '+(sel+1)+' of '+n+' · '+items[beads[sel]][0]+' · '+items[beads[sel]][2]+' mm':'Your strand is empty';
 $('tip').textContent=mode==='swap'?'Choose a material to replace bead '+(sel+1)+'.':n>=64?'Demo limit of 64 beads reached.':'Each tap adds a bead after the selected position.';
 [...$('palette').children].forEach((b,i)=>{b.className=mode==='swap'&&i===beads[sel]?'active':'';b.disabled=n>=64&&mode==='add'});
 $('strand').replaceChildren();
 beads.forEach((k,i)=>{
 let b=document.createElement('button');b.className=sel===i?'active':'';b.setAttribute('aria-label','Bead '+(i+1)+' '+items[k][0]);b.innerHTML='<img alt="" src="'+gem(k,i%5).toDataURL()+'">';
 let dest=null;
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dest=i};
 b.onpointermove=e=>{if(dest===null)return;let node=document.elementFromPoint(e.clientX,e.clientY)?.closest('#strand button');if(node){dest=[...$('strand').children].indexOf(node);$('strand').querySelector('.over')?.classList.remove('over');node.classList.add('over')}};
 b.onpointerup=()=>{if(dest!==null&&dest!==i)move(i,dest);else choose(i);dest=null};
 b.onpointercancel=()=>{dest=null;render()};b.onclick=e=>{if(!e.detail)choose(i)};$('strand').append(b)
 });estimate();draw()
}
const key='mitm-bracelet-v1';
$('save').onclick=()=>{try{localStorage.setItem(key,JSON.stringify({...snap(),size:$('size').value,notes:$('notes').value}));$('status').textContent='Saved'}catch{$('status').textContent='Storage unavailable'}};
$('load').onclick=()=>{try{let s=JSON.parse(localStorage.getItem(key));if(!s){$('status').textContent='No saved design';return}past.push(snap());future=[];$('size').value=s.size;$('notes').value=s.notes;restore(s);$('status').textContent='Opened'}catch{$('status').textContent='Cannot open'}};
function details(){return $('summary').textContent+'\n\nNotes: '+$('notes').value}
$('notes').oninput=()=>$('mail').href='mailto:Madeinthemood26@gmail.com?subject=Bracelet%20design%20inquiry&body='+encodeURIComponent(details());
$('show').onclick=()=>{
 stopMotion();setSpin(false);let old=[sel,tilt,yaw,gap];sel=-1;tilt=.45;yaw=gap=0;draw();$('photo').src=V.toDataURL();[sel,tilt,yaw,gap]=old;draw();
 let list=items.map(([name,c,mm,p],i)=>{let count=beads.filter(k=>k===i).length;return count?count+' × '+name+' ('+mm+' mm) · '+money(p*count):''}).filter(Boolean);
 $('summary').textContent='Stretch bracelet · Sample estimate '+money(cost())+'\nTarget inside length: '+$('size').value+' in\n'+$('length').textContent+'\n'+$('fit').textContent+'\n\n'+list.join('\n')+'\nCord and assembly · $18\n\nStringing order ('+total()+' mm of beads)\n'+beads.map(k=>items[k][0]).join(' → ')+'\n\nPlease confirm materials, fit and pricing.';
 $('notes').oninput();$('copy').textContent='Copy details';$('review').showModal()
};
$('closeBtn').onclick=()=>$('review').close();
$('download').onclick=()=>{let a=document.createElement('a');a.download='My-bracelet.png';a.href=$('photo').src;a.click()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(details());$('copy').textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents($('summary'));getSelection().removeAllRanges();getSelection().addRange(r);$('copy').textContent='Select & copy'}};

const mood=new URLSearchParams(location.search).get('mood');
const colors=new Map(Object.entries({moon:[11,4,11,10],daisy:[0,4,8,9],moss:[6,6,8,9],neon:[6,0,2,9],ember:[1,8,1,9],sunflower:[0,8,4,9],coral:[1,2,0,9],rose:[2,4,2,9],garnet:[1,7,5,9],lilac:[5,2,4,10],celestial:[3,7,4,9],onyx:[7,4,7,10]}));
if(colors.has(mood)){
 const palette=colors.get(mood);
 beads=[...Array(7).fill(palette).flat(),palette[1]];
 if(mood==='moon')beads.push(11,4,11,4);
 $('preset').selectedIndex=4;
 $('status').textContent='A starting design inspired by your chosen colors.';
}
render()

// Versioned links carry material IDs only. Never serialize the editor or a photo.
function patternLink(){
 const url=new URL('./',location.href);
 url.hash='design=v1-'+beads.map(n=>n.toString(12)).join('');
 return url.href;
}
function openPattern(){
 if(!location.hash.startsWith('#design='))return;
 const info=$('sharedInfo'),match=/^#design=v1-([0-9ab]{1,64})$/.exec(location.hash);
 info.hidden=false;
 if(!match){info.textContent='This design link is incomplete. Ask the sender for a new link.';return}
 past.push(snap());future=[];
 restore({beads:Array.from(match[1],c=>parseInt(c,12)),sel:0,preset:4});
 info.textContent='Someone shared a design with you. Make it yours and choose your own size.';
}
openPattern();
window.addEventListener('hashchange',openPattern);
function braceletCard(landscape=false){
 const card=document.createElement('canvas'),g=card.getContext('2d');
 card.width=landscape?1200:1080;card.height=landscape?630:1080;
 const w=card.width,h=card.height,x=landscape?866:w/2,y=landscape?310:514;
 const bg=g.createLinearGradient(0,0,w,h);
 bg.addColorStop(0,'#fffaf2');bg.addColorStop(1,'#f6e4dc');
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.textAlign=landscape?'left':'center';g.fillStyle='#422e26';
 const left=landscape?76:w/2;
 function line(text,size,height,weight=500){
   g.font=weight+' '+size+'px Manrope, sans-serif';g.fillText(text,left,height);
 }
 line('MADE  IN  THE  MOOD',landscape?28:32,landscape?143:109,700);
 if(landscape){line('Design your own',56,286);line('gemstone bracelet',56,358)}
 else line('Designed by me',54,903);
 line('madeinthemoodjewelry.com/studio',landscape?24:31,landscape?495:983);
 const radius=landscape?222:310,mm=Math.max(118,total());
 g.beginPath();g.arc(x,y,radius,0,tau);g.strokeStyle='#d5b792';g.lineWidth=3;g.stroke();
 let offset=0;
 beads.forEach((k,i)=>{
  const d=items[k][2],a=tau*(offset+d/2)/mm,r=radius*pi*d/mm;
  offset+=d;g.shadowColor='#43251355';g.shadowOffsetY=8;g.shadowBlur=10;
  g.drawImage(gem(k,i%5),x+radius*Math.sin(a)-r,y+radius*Math.cos(a)-r,2*r,2*r);
 });
 return card;
}
const shareBox=$('shareBox');
$('dismissShare').onclick=()=>shareBox.close();
$('sharePattern').onclick=async()=>{
 await document.fonts.ready;
 $('cardPreview').src=braceletCard().toDataURL();
 $('shareStatus').textContent='';
 $('manualLink').hidden=true;
 $('manualLink').value=patternLink();
 $('sendPattern').hidden=!navigator.share;
 shareBox.showModal();
};
function manualCopy(){
 const field=$('manualLink');field.hidden=false;field.focus();field.select();
 $('shareStatus').textContent='Select and copy the link above.';
}
$('copyPattern').onclick=async()=>{
 try{await navigator.clipboard.writeText(patternLink());$('shareStatus').textContent='Design link copied.'}
 catch{manualCopy()}
};
$('sendPattern').onclick=async()=>{
 try{await navigator.share({title:'My bracelet · Made in the Mood',text:'Here’s my bracelet. What would you change?',url:patternLink()})}
 catch(e){if(e.name!=='AbortError')manualCopy()}
};
$('saveCard').onclick=()=>{
 const a=document.createElement('a');a.download='Made-in-the-Mood-bracelet.png';a.href=$('cardPreview').src;a.click();
};
