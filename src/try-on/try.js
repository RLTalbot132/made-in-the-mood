// Work in wrist coordinates so shadows, skin and backdrop meet before rotation.
// Blend low-frequency lighting across a wider area than the detail layer.
function blendJoins(g,joins,vertical=false,scale=1){
 const W=g.canvas.width,H=g.canvas.height
 for(const joint of joins){
  const center=Math.round(joint)
  const radius=Math.min(Math.round(95*scale),center,(vertical?H:W)-center)
  if(radius<5)continue
  const image=vertical?g.getImageData(0,center-radius,W,radius*2):g.getImageData(center-radius,0,radius*2,H)
  const pixels=image.data, stride=vertical?4*W:4, step=vertical?4:8*radius
  for(let y=0;y<(vertical?W:H);y++){
   const base=y*step+radius*stride
   // Don't soften beads near a cut. The broadest feather is below the wrist.
   const span=Math.min(radius-1,Math.round(scale*(vertical?26:y>846||y<220?90:y>810?36:18)))
   for(let k=0;k<3;k++){
    let left=0,right=0
    const samples=Math.min(9,span)
    for(let j=0;j<samples;j++){
      left+=pixels[base+k-(j+1)*stride]
      right+=pixels[base+k+j*stride]
    }
    const delta=(right-left)/samples
    for(let j=0;j<span;j++){
     const a=base+k-(j+1)*stride,b=base+k+j*stride
     const t=j/span, light=.5*(1-t*t*(3-2*t))
     const detail=.5*Math.max(0,1-j/Math.max(3,7*scale))**2
     const change=delta*light+(pixels[b]-pixels[a]-delta)*detail
     pixels[a]+=change;pixels[b]-=change
    }
   }
  }
  g.putImageData(image,vertical?0:center-radius,vertical?center-radius:0)
 }
}
// Retain native pore detail on long bare sections by reflecting clean skin
// at natural scale instead of magnifying a short strip across the forearm.
function fold(n,span){const u=n%(span*2);return u<span?u:span*2-1-u}
const side=new Image()
let angled=false
function drawSide(list,W,H,w){
 // Assemble the side photograph from the hand out, aligning the wrist edges.
 const parts=[[754,1156,309,774,255,780],[459,754,314,792,309,774],[206,459,308,801,314,792]]
 const length=list.reduce((sum,i)=>sum+parts[i][1]-parts[i][0],0)
 const plane=document.createElement('canvas')
 plane.width=2600;plane.height=1024
 const g=plane.getContext('2d')
 g.fillStyle='#f7eeea';g.fillRect(0,0,2600,1024)
 let x=Math.round(1300-length/2)
 const joins=[x]
 for(let j=0;j<x;j++){
  const d=x-j-1,src=205-fold(d,206)
  const top=286+src*.107,bottom=821-src*.097
  const h=(498+Math.min(d,750)*.105)/(bottom-top)
  g.drawImage(side,src,0,1,1024,j,313-Math.min(d,750)*.05-top*h,1,1024*h)
 }
 for(const i of [...list].reverse()){
  const [a,b,t,l,u,m]=parts[i]
  for(let j=a;j<b;j++){
   let q=(j-a)/(b-a), top=t+(u-t)*q, bottom=l+(m-l)*q
   // Preserve the natural bend toward the hand at the end of Sunflower.
   if(i===0){top=309-54*Math.pow(q,4);bottom=774+6*Math.pow(q,5)}
   const pos=(x-1300+length/2)/Math.max(1,length)
   const h=(498-20*pos)/(bottom-top)
   g.drawImage(side,j,0,1,1024,x++,313-top*h,1,1024*h)
  }
  joins.push(x)
 }
 const h=(list.length?478:498)/525
 for(let j=x;j<2600;j++){
  const src=1156+Math.min(379,j-x)
  const d=j-x
  const lift=0.46*d*Math.exp(-d/55)
  const factor=h-lift/525
  g.drawImage(side,src,0,1,1024,j,313+lift-255*factor,1,1024*factor)
  const edge=313+lift+769*factor
  if(edge<1024)g.drawImage(side,src,1022,1,1,j,edge-1,1,1025-edge)
 }
 blendJoins(g,joins)
 // Smooth contact shadow beneath the hand without touching the last charm.
 const bottom=list.length?791:811
 const shadow=g.getImageData(x-25,bottom+3,100,84),px=shadow.data
 for(let row=0;row<84;row++){
  const weight=Math.min(1,row/10,(84-row)/22)
  for(let col=1;col<99;col++){
   const f=col/99,t=f*f*(3-2*f)
   for(let k=0;k<3;k++){
    const i=row*400+k,j=i+4*col
    px[j]+=weight*((1-t)*px[i]+t*px[i+396]-px[j])
   }
  }
 }
 g.putImageData(shadow,x-25,bottom+3)
 const s=Math.min(W/(Math.max(435,length)*.91+320),H/(580*w+length*.43))*(zoom?1.36:1)
 ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.42);ctx.scale(s,s*w)
 ctx.drawImage(plane,-1300,-552)
 ctx.drawImage(plane,0,0,2600,2,-1300,-1552,2600,1000)
 ctx.drawImage(plane,0,1022,2600,2,-1300,472,2600,1000)
 ctx.restore()
}
const $=s=>document.querySelector(s),c=$('canvas'),ctx=c.getContext('2d'),im=new Image()
const products=JSON.parse($('#catalog').textContent)
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const available=i=>products[i]&&products[i].status!=='sold'&&products[i].price!=null
const ids=[0,1,2].filter(available)
const options=i=>products[i].choices
const store='mitm-bag-2'
function readBag(){
 try{
  const rows=JSON.parse(localStorage.getItem(store)||'[]')
  return Array.isArray(rows)?rows.filter(r=>r && typeof r.id==='string' && Number.isInteger(r.i)&&Number.isInteger(r.qty)&&r.qty>0&&r.qty<=99):[]
 }catch{return []}
}
function valid(s){return typeof s==='string'&&/^[012]{0,3}-[0-3]-[0-3]-[0-2](-[01])?$/.test(s)}
let look=ids.slice(0,1),tone=1,size=0,before=false,zoom=false,bag=[],saved=[]
try{saved=JSON.parse(localStorage.moodLooks||'[]').filter(valid)}catch{}
const cuts=[[321,710,245,724,230,751],[710,1044,230,751,206,764],[1044,1306,206,764,192,770]]
const shades=['#f5d3bb','#e3ab81','#b57450','#774633']
function draw(){
 if(!im.naturalWidth || (angled&&!side.naturalWidth))return
 let list=before?[]:look,lines=[],w=+$('#wrist').value
 function band(start,end,l,r,L,R,n=end-start){
 for(let i=0;i<n;i++){let t=i/n;lines.push([start+(n>end-start?fold(i,end-start):Math.floor((end-start)*t)),l+(L-l)*t,r+(R-r)*t])}}
 band(0,321,245,724,245,724)
 list.forEach(i=>band(...cuts[i]))
 let end=lines.length
 band(1306,1535,192,770,192,770,Math.max(290,820-(end-321)*.65))
 let W=c.width=960,H=c.height=Math.round(W*c.clientHeight/c.clientWidth)
 let scale=Math.min(W/850,H/(Math.max(430,end-321)+160))*(zoom?1.38:1)
 let top=(H-(end-321)*scale)/2-321*scale
 ctx.fillStyle='#f7efea';ctx.fillRect(0,0,W,H)
 if(angled)drawSide(list,W,H,w);else for(let y=0;y<H;y++){
 let k=Math.floor((y-top)/scale),[sy,l,r]=lines[Math.min(lines.length-1,Math.max(0,k))]
 let width=(472+Math.max(0,k-300)*.105)*w*scale,f=width/(r-l),x=(W-(l+r)*f)/2
 ctx.drawImage(im,0,sy,1024,1,x,y,1024*f,1)
 if(x>0){ctx.drawImage(im,0,sy,2,1,0,y,x+1,1);ctx.drawImage(im,1022,sy,2,1,x+1024*f-1,y,W,1)}
 }
 if(!angled){
  let edge=321,joins=[top+edge*scale]
  for(const id of list){edge+=cuts[id][1]-cuts[id][0];joins.push(top+edge*scale)}
  blendJoins(ctx,joins,true,scale)
 }
 if(tone!==1){
 let data=ctx.getImageData(0,0,W,H),a=data.data
 for(let i=0;i<a.length;i+=4){
 let r=a[i],g=a[i+1],b=a[i+2],v=Math.min(1,Math.max(0,(r-g-10)/23),Math.max(0,(g-b-6)/14),Math.max(0,(b-58)/38),Math.max(0,(255-r)/7))
 let gain=[[1.09,1.17,1.25],[],[.8,.68,.63],[.58,.46,.42]][tone]
 for(let j=0;j<3;j++)a[i+j]*=1+v*(gain[j]-1)
 }ctx.putImageData(data,0,0)
 }
 c.setAttribute('aria-label',list.map(i=>products[i].title).join(' with ')||'Bare wrist')
}
function state(){return [look.join(''),tone,size,$('#wrist').selectedIndex,+angled].join('-')}
function restore(s){if(!valid(s))return
 let [ids,t,z,w,a]=s.split('-');look=[...new Set([...ids].map(Number))].filter(available);angled=a==="1";tone=+t;size=products[1]?.choices[+z]?+z:0;$('#wrist').selectedIndex=+w}
function price(i){return options(i)[i===1?size:0][1]}
function popup(title,html){$('h2').textContent=title;$('#inside').innerHTML=html;$('dialog').showModal()}
function photo(i){
 const p=products[i]
 popup(p.title,'<img src="../'+esc(p.large)+'" alt="'+esc(p.name)+'"><p>'+esc(p.name)+' · $'+price(i)+'</p><a href="../pieces/'+esc(p.slug)+'/">View piece in the shop →</a>')
}
function toggle(i){look=look.includes(i)?look.filter(x=>x!==i):look.concat(i);render()}
function move(j){[look[j],look[j-1]]=[look[j-1],look[j]];render()}
function view(){
 $('#topView').setAttribute('aria-pressed',String(!angled))
 $('#sideView').setAttribute('aria-pressed',String(angled))
 draw()
}
$('#topView').onclick=()=>{angled=false;view()}
$('#sideView').onclick=()=>{angled=true;view()}
side.onload=draw;side.src='angle.webp'
function render(){
 before=false;$('#compare').textContent='Before';$('#notice').textContent=''
 $('#tones').innerHTML='Skin tone '+shades.map((s,i)=>'<button class=tone style="background:'+s+'" aria-label="Tone '+(i+1)+'" aria-pressed="'+(tone===i)+'" onclick="tone='+i+';render()"></button>').join('')
 $('#items').innerHTML=[...look,...ids.filter(i=>!look.includes(i))].map(i=>{
 let {title:name,description:d,small:file}=products[i],j=look.indexOf(i),on=j>=0
 return '<div class="item '+(on?'on':'')+'"><button class=photo onclick="photo('+i+')"><img src="../'+esc(file)+'" alt="Original photo of '+name+'"></button><div class=grow><div class=name>'+name+'</div><div class=sub>'+esc(d)+' · $'+price(i)+'</div>'+
 (i===1&&on?'<select aria-label="Celestial Bond length" onchange="size=this.selectedIndex;render()">'+options(i).map(([v],z)=>'<option '+(size===z?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':'')+
 (j>0?'<button class=tool onclick="move('+j+')">↑ Toward hand</button>':'')+'</div><button class=toggle onclick="toggle('+i+')" aria-label="'+(on?'Remove ':'Try ')+name+'">'+(on?'−':'+')+'</button></div>'}).join('')
 $('#count').textContent=look.length+' selection'+(look.length===1?'':'s')
 $('#sum').textContent='$'+look.reduce((v,i)=>v+price(i),0)
 for(let id of ['add','save','share','compare','clear'])$('#'+id).disabled=!look.length
 refreshBag();view()
}
$('#clear').onclick=()=>{look=[];render()}
$('#wrist').onchange=render
$('#zoom').onclick=()=>{zoom=!zoom;$('#zoom').textContent=zoom?'Zoom −':'Zoom +';draw()}
$('#compare').onclick=()=>{before=!before;$('#compare').textContent=before?'After':'Before';draw()}
$('#save').onclick=()=>{saved=[state(),...saved.filter(s=>s!==state())];try{localStorage.moodLooks=JSON.stringify(saved);$('#notice').textContent='Saved on this browser.'}catch{$('#notice').textContent='Saved for this visit.'}}
$('#saved').onclick=()=>popup('Saved looks',saved.map((s,i)=>'<p><button class=outline onclick="restore(saved['+i+']);render();document.querySelector(\'dialog\').close()">'+[...s.split('-')[0]].map(v=>products[v]?.title||'Unavailable').join(' + ')+(s.endsWith('-1')&&s.split('-').length===5?' · Angled':' · Top')+' · Tone '+(+s.split('-')[1]+1)+'</button></p>').join('')||'<p>Choose pieces and tap Save look to keep them here.</p>')
$('#share').onclick=async()=>{let link=location.href.split('#')[0]+'#'+state();try{await navigator.clipboard.writeText(link);$('#notice').textContent='Link copied. Share it with a friend.'}catch{prompt('Copy this look link',link)}}
function refreshBag(){
 bag=readBag()
 $('#bag').textContent='Bag ('+bag.reduce((n,r)=>n+r.qty,0)+')'
}
window.addEventListener('pageshow',refreshBag)
window.addEventListener('storage',refreshBag)
$('#bag').onclick=()=>location.assign('../#bag')
$('#add').onclick=()=>{
 if(!look.length||!look.every(available))return
 const rows=readBag()
 for(const id of look){
  const p=products[id],i=id===1?size:0, row=rows.find(r=>r.id===p.slug&&r.i===i)
  if(row)row.qty=Math.min(99,row.qty+1)
  else rows.push({id:p.slug,i,qty:1})
 }
 try{localStorage.setItem(store,JSON.stringify(rows))}catch{
  $('#notice').textContent='Your browser could not save the bag. Tap a product photo to order directly.';return
 }
 refreshBag()
 history.replaceState(null,'','#'+state())
 $('#bag').click()
}
if(!ids.length)$('#items').insertAdjacentHTML('beforebegin','<p>No pieces available right now. <a href="../#shop">Browse the shop</a></p>')
restore(location.hash.slice(1));im.onload=draw;im.src='wrist.webp';render();window.onresize=draw
