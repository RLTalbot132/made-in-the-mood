(()=>{
const canvas=$('source'),cx=canvas.getContext('2d',{willReadFrequently:true}),dialog=$('ideas');
const thumbs=items.map((_,k)=>gem(k).toDataURL());
const rgb=h=>h.match(/../g).map(a=>parseInt(a,16)),hex=c=>'#'+c.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
function lab(c){
 const [r,g,b]=c.map(x=>x<=10.31?x/3294.6:((x/255+.055)/1.055)**2.4);
 const l=Math.cbrt(.41222*r+.53633*g+.05145*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.28172*g+.62998*b);
 return [.21045*l+.79362*m-.00407*s,1.97799*l-2.42859*m+.45059*s,.0259*l+.78277*m-.80868*s]
}
const dist=(a,b)=>.6*(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const stones=items.map((a,i)=>({i,c:lab(rgb(a[1]))})).filter(x=>x.i!==9&&x.i!==10);
function palette(data){
 const buckets=new Map();
 for(let i=0;i<data.length;i+=4){
 if(data[i+3]<100)continue;
 const c=Array.from(data.subarray(i,i+3)),k=c.map(x=>x>>4).join('.');
 let v=buckets.get(k)||[0,0,0,0];for(let j=0;j<3;j++)v[j]+=c[j];v[3]++;buckets.set(k,v)
 }
 let colors=Array.from(buckets.values(),v=>{let c=v.slice(0,3).map(x=>x/v[3]),p=lab(c);return {c,p,weight:Math.pow(v[3],.34)*(.085+10*Math.hypot(p[1],p[2]))}});
 let picks=[];
 while(colors.length&&picks.length<5){
 let best=colors.reduce((a,b)=>a.weight>=b.weight?a:b);picks.push(best.c);
 colors=colors.filter(x=>dist(x.p,best.p)>.006);
 }
 return picks
}
function match(colors){
 let out=[];
 for(let c of colors){let p=lab(c),nearest=stones.reduce((a,b)=>dist(a.c,p)<dist(b.c,p)?a:b).i;if(!out.includes(nearest))out.push(nearest)}
 return out
}
function pattern(ids,metal,target,style){
 const [a,b=a===4?7:4,c=[4,7,11].find(x=>x!==a&&x!==b)]=ids;
 const parts=[[a,a,a,b,a,a,c,b],[a,b,c,b,a,c],[a,a,b,c,c,c,b,a]][style],period=[7,5,3][style];
 let best,score=Infinity;
 for(let n=7;n<=58;n++){
 let core=Array.from({length:n},(_,i)=>parts[i%parts.length]);
 let mm=core.reduce((v,k)=>v+items[k][2],0),diam=Math.max(...core.map(k=>items[k][2]));
 for(let count=1;count<=Math.min(n,64-n);count++){
 let size=(mm+count*4-pi*diam)/25.4,err=Math.abs(size-target)*100+Math.abs(count-n/period)*.35;
 if(err>=score)continue;
 score=err;let seq=[];
 core.forEach((k,i)=>{seq.push(k);if(Math.floor((i+1)*count/n)>Math.floor(i*count/n))seq.push(metal)});
 best={seq,size,price:18+seq.reduce((v,k)=>v+items[k][3],0)}
 }
 }
 return best
}
let tones=[],lead=0,choice=0,options=[],generation=0;
function refresh(){
 $('patterns').replaceChildren();$('tones').replaceChildren();$('matches').textContent='';$('usePattern').disabled=true;
 if(!tones.length)return;
 tones.forEach((tone,i)=>{
 let btn=document.createElement('button');btn.style.background=hex(tone);btn.title='Match '+hex(tone)+' to '+items[match([tone])[0]][0];btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',i===lead);btn.onclick=()=>{lead=i;refresh()};$('tones').append(btn)
 });
 const ids=match([tones[lead],...tones]).slice(0,3);
 $('matches').textContent='Closest stones · '+ids.map(k=>items[k][0]).join(', ');
 if(!$('aim').validity.valid){$('patterns').textContent='Enter 4–12 inches in steps of 0.05.';return}
 options=['Quiet accents','Color rhythm','Bold clusters'].map((name,i)=>{
 let opt=pattern(ids,+$('metal').value,+$('aim').value,i),b=document.createElement('button');
 b.className='pattern';b.setAttribute('aria-pressed',choice===i);
 b.innerHTML='<span class="row"><b>'+name+'</b>'+money(opt.price)+'</span><span class="beadline"></span><small>'+opt.seq.length+' beads · ≈ '+opt.size.toFixed(2)+' in inside</small>';
 const sum=opt.seq.reduce((v,k)=>v+items[k][2],0);
 opt.seq.forEach(k=>{let img=new Image();img.src=thumbs[k];img.alt='';img.style.width=(100*items[k][2]/sum)+'%';b.querySelector('.beadline').append(img)});
 b.onclick=()=>{choice=i;[...$('patterns').children].forEach((node,j)=>node.setAttribute('aria-pressed',j===i));$('usePattern').textContent='Use '+name};
 $('patterns').append(b);if(choice===i)$('usePattern').textContent='Use '+name;return opt
 });
 $('usePattern').disabled=false;
}
function clear(){
 generation++;tones=[];canvas.width=canvas.height=0;$('file').value='';$('forget').hidden=true;$('feedback').textContent='Choose a photo or try an example.';refresh()
}
async function read(file){
 clear();let token=generation,local=typeof file!=='string',url=local?URL.createObjectURL(file):file;
 $('feedback').textContent='Finding colors…';
 try{
 const img=new Image();img.src=url;await img.decode();if(token!==generation)return;
 const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
 canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));cx.drawImage(img,0,0,canvas.width,canvas.height);
 let sample=document.createElement('canvas');sample.width=sample.height=96;
 const ctx=sample.getContext('2d');ctx.drawImage(canvas,0,0,96,96);
 tones=palette(ctx.getImageData(0,0,96,96).data);if(!tones.length)throw Error();
 lead=choice=0;$('forget').hidden=false;$('feedback').textContent='Tap the photo or a swatch to choose the main color.';refresh()
 }catch(e){if(token===generation){clear();$('feedback').textContent='Unable to read that photo. Try a JPEG or PNG.'}}
 finally{if(local)URL.revokeObjectURL(url)}
}
canvas.onclick=e=>{
 let r=canvas.getBoundingClientRect(),x=clamp(Math.floor((e.clientX-r.left)*canvas.width/r.width),0,canvas.width-1),y=clamp(Math.floor((e.clientY-r.top)*canvas.height/r.height),0,canvas.height-1);
 let pixel=cx.getImageData(x,y,1,1).data;if(pixel[3]<100)return;
 let c=Array.from(pixel.slice(0,3));tones=[c,...tones.filter(t=>hex(t)!==hex(c))].slice(0,5);lead=0;refresh()
};
$('inspire').onclick=()=>{setSpin(false);stopMotion();$('aim').value=$('size').value;dialog.showModal();dialog.scrollTop=0;if(!tones.length)read('sunset.jpg');else refresh()};
$('sunset').onclick=()=>read('sunset.jpg');$('garden').onclick=()=>read('garden.jpg');
$('upload').onclick=()=>$('file').click();$('file').onchange=e=>{let file=e.target.files[0];if(file)read(file)};
$('exitIdeas').onclick=()=>dialog.close();$('forget').onclick=clear;dialog.onclose=clear;
$('aim').oninput=refresh;$('metal').onchange=refresh;
$('usePattern').onclick=()=>{
 const seq=options[choice].seq.slice(),size=$('aim').value;
 dialog.close();edit(()=>{beads=seq;sel=0;mode='swap';$('size').value=size});
 $('reset').click();V.scrollIntoView({block:'center'});if(!reduced())beginMotion()
};
})();
