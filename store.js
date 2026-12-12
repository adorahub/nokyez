const $ = s => document.querySelector(s)
const products = [
 ['Core boxer briefs',15000,'Men',0],
 ['Ribbed crop tank',21000,'Women',1],
 ['Crew socks',8500,'Socks',2],
 ['Flex sports bra',19000,'Women',3],
 ['Boxer briefs • 2 pack',27000,'Men',0],
 ['Crew socks • 3 pack',22000,'Socks',2]
]
const money = n => '₦'+n.toLocaleString('en-NG')
const dialog = $('dialog')
const bag = JSON.parse(localStorage.nokBag || '{}')
const wish = new Set(JSON.parse(localStorage.nokWish || '[]'))
function persist(){
 localStorage.nokBag=JSON.stringify(bag)
 localStorage.nokWish=JSON.stringify([...wish])
 $('#count').textContent=Object.values(bag).reduce((a,b)=>a+b,0)||''
}
persist()
function panel(title,body){
 $('article').innerHTML='<h2>'+title+'</h2>'+body
 if(!dialog.open) dialog.showModal()
 dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog && e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
function photo(i){
 return '<img src="item'+products[i][3]+'.webp" alt="'+products[i][0]+'">'
}
function card(i){
 return '<button class="card" onclick="detail('+i+')">'+photo(i)+products[i][0]+'<br>'+money(products[i][1])+'</button>'
}
function render(category=''){
 $('#heading').textContent=category||'For Him & Her'
 $('#grid').innerHTML=[0,1,2,3].filter(i=>!category||products[i][2]===category).map(card).join('')
 const bundles=[4,5].filter(i=>!category||products[i][2]===category)
 $('#sets').innerHTML=bundles.map(card).join('')
 $('#sets').previousElementSibling.hidden=!bundles.length
}
function shop(category){
 dialog.close()
 render(category)
 $('#catalog').scrollIntoView()
}
render()
const groups=['Men','Women','Socks','']
function links(tiles){
 return groups.map((name,i)=>'<button class="card" onclick="shop(groups['+i+'])">'+(tiles?photo(i):'')+'Shop '+(name||'all')+' →</button>').join('')
}
$('#tiles').innerHTML=links(true)
function menu(){panel('Shop',links(false))}
function saved(){panel('Wishlist',[...wish].map(card).join('')||'Your wishlist is empty.')}
function searchStore(){
 panel('Search','<input type="search" placeholder="Search products" aria-label="Search products"><div id="results"></div>')
 const input=$('article input')
 input.oninput=()=>$('#results').innerHTML=products.map(([name,,cat],i)=>(name+' '+cat).toLowerCase().includes(input.value.trim().toLowerCase())?card(i):'').join('')||'<p>No products found.</p>'
 input.focus()
 input.oninput()
}
function detail(i){
 const [name,price,cat]=products[i]
 const sizes=cat==='Socks'?['One size']:['S','M','L','XL','XXL']
 panel(name,photo(i)+'<p>'+money(price)+'</p><label>Size<select>'+sizes.map(s=>'<option>'+s+'</option>').join('')+'</select></label><button class="cta" id="add">Add to bag</button><button id="heart"></button>')
 $('#add').onclick=()=>change(i+'-'+$('select').value,1)
 const heart=$('#heart')
 const label=()=>heart.textContent=wish.has(i)?'Remove from wishlist':'Add to wishlist'
 heart.onclick=()=>{wish.has(i)?wish.delete(i):wish.add(i);persist();label()}
 label()
}
function change(key,delta){
 bag[key]=(bag[key]||0)+delta
 if(!bag[key])delete bag[key]
 persist()
 cart()
}
function cart(){
 let total=0
 const rows=Object.entries(bag).map(([key,n],j)=>{
  const [i,size]=key.split('-')
  const [name,price]=products[i]
  total+=price*n
  return '<p>'+name+' · '+size+'</p><div class="line"><button aria-label="Decrease" data-index="'+j+'">−</button>'+n+'<button aria-label="Increase" data-index="'+j+'">+</button>'+money(price*n)+'</div>'
 }).join('')
 panel('Shopping bag',rows?rows+'<p>Subtotal　'+money(total)+'</p><p>Preview only. Checkout is unavailable.</p>':'Your bag is empty.')
 document.querySelectorAll('[data-index]').forEach(btn=>btn.onclick=()=>change(Object.keys(bag)[btn.dataset.index],btn.textContent==='+'?1:-1))
 $('article').insertAdjacentHTML('beforeend','<button class="cta" onclick="shop()">Continue shopping</button>')
}
function slide(i){
 $('#num').textContent='0'+(i+1)
 $('#models').style.transform='translateX(-50%) '+['','scaleX(-1)','scale(1.4)','scale(-1.4,1.4)'][i]
 $('h1').innerHTML=['EVERYDAY','CLEAN','SOFT','PURE'][i]+'<br><span>'+['COMFORT','LINES','LAYERS','COTTON'][i]+'</span>'
 $('#slides').innerHTML=groups.map((_,j)=>'<button aria-label="Slide '+(j+1)+'" class="'+(i===j?'active':'')+'" onclick="slide('+j+')"></button>').join('')
}
slide(0)
