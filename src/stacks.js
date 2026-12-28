(()=>{
'use strict';
const D=window.MITM,$=id=>document.getElementById(id),root=new URL(D.base||'./',location.href);
const h=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>'$'+Number(n.toFixed(2)),url=s=>h(new URL(s.replace(/^\//,''),root).href);
const product=new Map(D.pieces.map(p=>[p.slug,p]));
const sizes=p=>p.options?.length?p.options:Array.from((p.sizes||'').matchAll(/([\d.]+) in \(\$([\d.]+)\)/g),m=>[m[1]+' in',+m[2]]);
function options(p){const all=sizes(p);return all.length?all:[[p.sizes?.split(';')[0]||'One size',p.price]]}
function choices(p){return '<select aria-label="Size for '+h(p.name)+'">'+options(p).map(([s,price],i)=>'<option value="'+i+'">'+h(s)+(options(p).length>1?' · '+money(price):'')+'</option>').join('')+'</select>'}
const looks=[];
if(D.review){
 const samples=[['Raspberry Jade',34,0],['Lavender Amethyst',38,1],['Dainty Pearl',42,2],['Olive Jade',36,3],['Golden Bead',29,4]];
 samples.forEach(([name,price,i])=>product.set('demo'+i,{slug:'demo'+i,name,price,sample:true,status:i===4?'sold':'ready',options:[6.5,7,7.5,8].map(s=>[s+' in',price])}));
 looks.push({name:'Sugar Rush',sample:true,photo:'rush',pieces:['demo0','demo1','demo2']},{name:'Dirty Martini',sample:true,photo:'martini',pieces:['demo3','demo2','demo4']});
}
for(const look of D.lookbook.looks||[])looks.push(look);
const panel=$('panel'),inside=$('inside'),store='mitm-bag-2';
let bag=[];
try{bag=JSON.parse(localStorage.getItem(store)||'[]').filter(r=>{const p=product.get(r.id);return p&&p.status!=='sold'&&Number.isInteger(r.qty)&&r.qty>0&&r.qty<=99&&Number.isInteger(r.i)&&options(p)[r.i]})}catch{}
function count(){
 const n=bag.reduce((a,b)=>a+b.qty,0);
 $('count').textContent=n;$('openBag').ariaLabel='Shopping bag, '+n+' items';
 try{localStorage.setItem(store,JSON.stringify(bag))}catch{}
}
count();
function add(p,i){
 const found=bag.find(r=>r.id===p.slug&&r.i===i);
 if(found)found.qty=Math.min(99,found.qty+1);else bag.push({id:p.slug,i,qty:1});
 count()
}
function openPanel(name,html){
 $('panelName').textContent=name;inside.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0
}
function showBag(){
 const sample=bag.some(r=>product.get(r.id).sample);
 let total=0,lines=[];
 const list=bag.map((r,j)=>{
  const p=product.get(r.id),[size,price]=options(p)[r.i];
  total+=price*r.qty;lines.push(r.qty+' × '+p.name+' · '+size+' · '+money(price*r.qty));
  return '<div class="bagRow"><div><b>'+h(p.name)+'</b>'+(p.sample?' · Sample':'')+'<br><small>'+h(size)+'</small></div><div class="qty"><button aria-label="Decrease quantity" data-j="'+j+'" data-d="-1">−</button>'+r.qty+'<button aria-label="Increase quantity" data-j="'+j+'" data-d="1">+</button></div><b>'+money(price*r.qty)+'</b><button data-j="'+j+'" data-d="0">Remove</button></div>'
 }).join('');
 const draft='Hi Ashley,\nPlease confirm availability, sizing, shipping and total for these items.\n\n'+lines.join('\n')+'\nSubtotal '+money(total);
 openPanel('Your bag',list+(bag.length?'<div class="bar2"><b>Subtotal</b><b>'+money(total)+'</b></div>'+(sample?'<p>Preview only. Remove sample bracelets to request a quote.</p>':'<p>Ashley confirms availability, shipping and the final price before payment.</p><a class="btn btn-dark" href="mailto:'+h(D.settings.email)+'?subject=Jewelry%20request&body='+encodeURIComponent(draft)+'">Open email draft</a>'):'<p>Your bag is empty.</p>')+' <button class="btn btn-ghost" id="more">Continue shopping</button>');
 $('more').onclick=()=>panel.close();
 inside.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{
 const r=bag[b.dataset.j],d=+b.dataset.d;
 r.qty=d?Math.min(99,r.qty+d):0;bag=bag.filter(x=>x.qty);count();showBag()})
}
$('openBag').onclick=showBag;
if(location.hash==='#bag')showBag();
window.addEventListener('pageshow',ev=>{if(ev.persisted){
 try{bag=JSON.parse(localStorage.getItem(store)||'[]').filter(r=>product.has(r.id)&&options(product.get(r.id))[r.i]);count()}catch{}
}});
window.attachBag=(p,target)=>{
 if(!p||!target||p.status==='sold'||p.price==null)return;
 const wrap=document.createElement('div');wrap.className='buyOne';
 wrap.innerHTML=choices(p)+(['bracelet','set'].includes(p.type)?' <button class="fitLink">Find my size</button>':'')+'<button class="btn btn-dark">Add to bag</button>';
 wrap.querySelector('.btn').onclick=()=>{add(p,+wrap.querySelector('select').value);showBag()};
 if(wrap.querySelector('.fitLink'))wrap.querySelector('.fitLink').onclick=()=>help('fit');
 if(Number.isInteger(p.tryIndex)){
  const link=document.createElement('a');
  link.className='btn btn-ghost';link.textContent='Try It On';
  const updateLink=()=>{link.href=new URL('try-on/#'+p.tryIndex+'-1-'+(p.tryIndex===1?wrap.querySelector('select').value:0)+'-1-0',root).href};
  updateLink();wrap.querySelector('select').addEventListener('change',updateLink);wrap.append(link)
 }
 target.prepend(wrap)
};
if(D.open)window.attachBag(product.get(D.open),document.querySelector('#piece-page .pd-ask'));
function image(l){
 return l.sample?'<span role="img" aria-label="'+h(l.name)+' wrist example" class="wrist '+l.photo+'"></span>':'<img class="wrist" src="'+url(l.photo)+'" alt="'+h(l.name)+'">';
}
function thumb(p){
 if(!p.sample)return p.photos[0]?'<img class="bead" alt="" src="'+url(p.photos[0].small)+'">':'';
 const i=+p.slug.slice(4);
 if(i>2)return '<span class="bead swatch sw'+i+'"></span>';
 return '<span class="bead mini mini'+i+'"></span>'
}
function showStack(l){
 const ps=l.pieces.map(id=>product.get(id)).filter(Boolean);
 const rows=ps.map((p,i)=>{
 const sold=p.status==='sold'||p.price==null;
 return '<div class="pick">'+thumb(p)+'<div><label><input type="checkbox" '+(sold?'disabled':'checked')+'> '+h(p.name)+'</label>'+(sold?'<strong>Sold out</strong>':choices(p))+(p.returns?'<small style="display:block">Returns · '+h(p.returns)+'</small>':'')+'</div><b></b></div>'
 }).join('');
 openPanel(l.name,'<div class="detail">'+image(l)+'<div>'+(l.sample?'<small>Sample stack · Illustrative prices and sizes</small>':'')+rows+'<button id="fitLink">Find my size</button><div class="bar2" aria-live="polite"><span>Subtotal</span><b id="sum"></b></div><button class="btn btn-dark" id="buyStack"></button></div></div>');
 const picks=[...inside.querySelectorAll('.pick')];
 function update(){
  const selected=[];let total=0;
  picks.forEach((row,j)=>{
   const sel=row.querySelector('select');if(!sel)return;
   const i=+sel.value,p=ps[j],price=options(p)[i][1];
   row.querySelector('b').textContent=money(price);
   if(row.querySelector('input').checked){selected.push([p,i]);total+=price}
  });
  const n=selected.length;
  $('sum').textContent=money(total);$('buyStack').disabled=!n;
  $('buyStack').textContent=n?'Add '+n+' bracelet'+(n===1?'':'s')+' to bag':'Choose a bracelet';
  $('buyStack').onclick=()=>{selected.forEach(([p,i])=>add(p,i));showBag()}
 }
 picks.forEach(row=>row.onchange=update);$('fitLink').onclick=()=>help('fit');update()
}
const grid=$('looksGrid');
for(const l of looks){
 const button=document.createElement('button');button.className='stack';
 button.innerHTML=image(l)+'<span class="stackTitle">'+h(l.name)+'</span>'+(l.sample?'<small>Preview · Sample stack</small>':'')+'<span class="go">Shop this stack →</span>';
 button.onclick=()=>showStack(l);grid.append(button)
}
D.pieces.filter(p=>p.type==='set'&&p.photos.length&&p.price!=null).forEach(p=>{
 const a=document.createElement('a');a.className='stack';a.href=url('pieces/'+p.slug+'/');
 a.innerHTML='<span class="wrist set-photo"><img alt="" src="'+url((p.photos[p.cover]||p.photos[0]).large)+'"></span><span class="stackTitle">'+h(p.name.split(' ').slice(0,2).join(' '))+'</span><small>Complete set · '+(p.status==='sold'?'Sold out':(sizes(p).length>1?'From ':'')+money(p.price))+'</small><span class="go">View set →</span>';grid.append(a)
});
document.addEventListener('click',e=>{if(!e.target.closest('summary'))$('shopMenu').open=false});

const pages={
care:['Jewelry Care','<p>A little care goes a long way. To keep your gemstones, freshwater pearls, and gold-filled details looking their best, put your jewelry on after applying lotion or perfume. Take it off before showering, swimming, working out, or sleeping.</p><p>After wearing, gently wipe your piece with a soft, dry cloth and store it separately in a pouch or jewelry box to help prevent scratches. Skip harsh cleaners and ultrasonic cleaners, especially for pieces with pearls.</p>'],
fit:['Sizing Guide','<p>Wrap a soft measuring tape around your wrist where you’d like your bracelet to sit. Keep the tape comfortably snug without pulling it tight. If you don’t have a measuring tape, use a piece of string, then lay it flat against a ruler.</p><label>Wrist size in inches <input id="inches" type="number" min="1" max="24" step="any" value="6.5"></label><label>Preferred fit <select id="ease"><option value=".25">Snug · add ¼ inch</option><option selected value=".5">Comfortable · add ½ inch</option><option value=".75">Loose · add ¾ inch</option></select></label><output id="recommend"></output><p>Chunky beads can make a bracelet feel tighter than a dainty bracelet of the same length. If you’re between sizes, choose the longer option or reach out for help.</p>'],
ship:['Shipping & Returns',`
<h3>Shipping</h3>
<p>Add your pieces to the bag, then open and send the email draft. I’ll confirm availability, shipping options and costs, and your total before you pay.</p>
<h3>Returns</h3>
<p>Items eligible for return must be returned within <strong>14 days of delivery</strong>. Please check the product page for return eligibility before ordering.</p>
<p>To start a return, reach out through the <button class="policyLink" data-topic="Return request">Contact page</button> with your order number before sending your jewelry back. You’re responsible for return shipping costs and for any loss in value if the item comes back in a different condition than you received it.</p>
<h3>Need help with your order?</h3>
<p>If your jewelry arrives damaged or something isn’t right, please reach out through the <button class="policyLink" data-topic="Order issue">Contact page</button> so I can help.</p>`],
ask:['Questions & Custom Requests','<form id="request"><label>Your name<input required maxlength="70" name="customer"></label><label>How can we help?<select name="topic"><option>Order question</option><option>Sizing help</option><option>Custom design</option><option>Shipping and returns</option><option>Return request</option><option>Order issue</option></select></label><label id="orderField" hidden>Order number<input name="orderId" maxlength="80" pattern=".*\\S.*"></label><label>Message<textarea name="message" rows="5" required maxlength="900"></textarea></label><button class="btn btn-dark">Open email draft</button><p>Send the draft in your email app or write to '+h(D.settings.email)+'.</p></form>']
};
function help(k){
 const [title,body]=pages[k];$('helpName').textContent=title;$('guide').innerHTML=body;
 if(!$('helpBox').open)$('helpBox').showModal();
 if(k==='fit'){
  function rec(){const n=$('inches');$('recommend').textContent=n.value&&n.validity.valid?'Try '+Number((+n.value+ +$('ease').value).toFixed(2))+' inches':'Enter a wrist size.'}
  $('inches').oninput=$('ease').onchange=rec;rec()
 }
 $('helpBox').scrollTop=0;
 if(k==='ship')$('guide').querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{
   help('ask');const field=$('request').elements.topic;field.value=b.dataset.topic;field.onchange();$('request').elements.customer.focus()
 });
 if(k==='ask'){
  const form=$('request'),f=form.elements;
  f.topic.onchange=()=>{
   f.orderId.required=f.topic.value==='Return request';
   $('orderField').hidden=!f.orderId.required&&f.topic.value!=='Order issue';
   f.orderId.disabled=$('orderField').hidden;
  };
  f.topic.onchange();
  form.onsubmit=e=>{
   e.preventDefault();
   const order=f.orderId.disabled?'':f.orderId.value.trim();
   const body=[order?'Order number '+order:'',f.message.value,f.customer.value].filter(Boolean).join('\n\n');
   location.href='mailto:'+D.settings.email+'?subject='+encodeURIComponent(f.topic.value)+'&body='+encodeURIComponent(body)
  }
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(b)help(b.dataset.info)})
if(location.hash==='#shipping-returns')help('ship');
window.addEventListener('hashchange',()=>{if(location.hash==='#shipping-returns')help('ship')});
})();
