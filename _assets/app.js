const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const theme = $('#theme')
function setTheme(dark) {
  document.body.classList.toggle('dark',dark)
  theme.setAttribute('aria-pressed',String(dark))
}
try { setTheme(localStorage.getItem('theme')==='dark') } catch { setTheme(false) }
theme.onclick=()=>{
  setTheme(!document.body.classList.contains('dark'))
  try { localStorage.setItem('theme',theme.getAttribute('aria-pressed')==='true'?'dark':'light') } catch {}
}
const toggle=$('#toggle')
function menu(open){
  $('#links').classList.toggle('open',open)
  toggle.setAttribute('aria-expanded',String(open))
  if(!open) $('nav details').open=false
}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')!=='true')
function dismiss(){
  menu(false)
  if($('#matches')) $('#matches').hidden=true
}
document.addEventListener('keydown',e=>{if(e.key==='Escape') dismiss()})
document.addEventListener('click',e=>{
  if(!e.target.closest('header')||e.target.closest('a')) menu(false)
  else if(!e.target.closest('nav')) $('nav details').open=false
  if($('#matches')&&!e.target.closest('.finder')) $('#matches').hidden=true
  const action=e.target.closest('[data-tool]')
  if(action) openTool(action.dataset.tool)
})

const bed={'Length (ft)':8,'Width (ft)':4}
const volume=(l,w,d)=>l*w*d/12
const tools=[
 ['soil','Soil calculator','Find the volume of soil needed to fill a raised bed.',{...bed,'Fill depth (in)':10},volume,'cu ft','Multiply the inside length and width by the fill depth in feet.'],
 ['spacing','Plant spacing','Fit rows of seedlings into a rectangular plot.',{...bed,'Plant gap (in)':12,'Row gap (in)':18},(l,w,p,r)=>Math.floor(l*12/p)*Math.floor(w*12/r),'plants','Each row runs along the length. Allow half a gap at each edge and count only full spaces.'],
 ['mulch','Mulch calculator','Estimate the cubic yards of mulch for a path or border.',{...bed,'Layer depth (in)':3},(...v)=>volume(...v)/27,'cu yd','Divide the layer volume in cubic feet by 27 to get cubic yards.'],
 ['water','Water needs','Convert a target watering depth into US gallons.',{...bed,'Water depth (in)':1},(...v)=>volume(...v)*1728/231,'gal','This assumes even coverage with no runoff. One US gallon occupies 231 cubic inches.'],
 ['pots','Pot volume','Measure the soil capacity of round, straight-sided pots.',{'Inside diameter (in)':14,'Fill height (in)':12},(d,h)=>Math.PI*(d/2)**2*h/1728,'cu ft','Multiply the circular base area by the fill height. Tapered pots will hold less.'],
 ['bags','Soil bags','Round a bulk soil estimate up to whole bags.',{'Soil needed (cu ft)':32,'Bag size (cu ft)':1.5},(n,b)=>Math.ceil(n/b),'bags','Divide the total volume by the volume on the bag label and round up.'],
 ['seeds','Seed count','Allow for germination when planning how many seeds to sow.',{'Target plants':24,'Germination (%)':85},(n,g)=>Math.ceil(n*100/g),'seeds','Divide your target by the expected germination fraction. Actual sprouting varies.'],
 ['timer','Sprinkler timer','Use a catch test to estimate your irrigation time.',{'Test time (min)':10,'Collected depth (in)':0.2,'Target depth (in)':0.5},(t,d,h)=>t*h/d,'min','Scale your test duration by the ratio of target to collected depth at constant flow.'],
 ['area','Bed area','Calculate the growing area inside a rectangular frame.',bed,(a,b)=>a*b,'sq ft','Multiply the inside dimensions. Subtract paths separately.'],
 ['fence','Garden fencing','Measure the perimeter of a rectangular garden.',bed,(a,b)=>2*(a+b),'ft','Add twice the length to twice the width. This includes the full span of any gates.']
]
const dialog=$('dialog')
$('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function openTool(id){
  const item=tools.find(t=>t[0]===id)
  if(!item)return
  dismiss()
  const [,title,desc,fields,calculate,unit,note]=item
  const calc=$('#calc')
  calc.innerHTML='<small>Garden tools</small><h2 id="calcTitle">'+title+'</h2><p>'+desc+'</p>'+
    Object.entries(fields).map(([label,n])=>'<label>'+label+'<input type="number" required min="0.001" step="any" max="'+(label.includes('%')?100:1000000)+'" value="'+n+'"></label>').join('')+
    '<output></output><p>'+note+'</p>'
  calc.oninput=()=>{
    const inputs=all('#calc input')
    const result=calculate(...inputs.map(el=>el.valueAsNumber))
    $('#calc output').textContent=inputs.every(el=>el.validity.valid)?
      (result>0&&result<0.001?'< 0.001':result.toLocaleString('en-US'))+' '+unit:'Check the highlighted values.'
  }
  calc.oninput()
  dialog.showModal()
}
const match=value=>tools.filter(t=>value.trim().toLowerCase().split(/\s+/).every(term=>t.slice(0,3).join(' ').toLowerCase().includes(term)))
function cards(items){
  $('#tools').innerHTML=items.map(([id,title,desc])=>'<button data-tool="'+id+'"><strong>'+title+' ↗</strong>'+desc+'</button>').join('')
}
if($('#filter')){
  const filter=$('#filter')
  filter.value=new URLSearchParams(location.search).get('q')||''
  filter.oninput=()=>{
    const items=match(filter.value)
    cards(items)
    $('#status').textContent=items.length?items.length+' of 10 tools':'No matches. Try soil, water or seeds.'
  }
  filter.oninput()
  function linkedTool(){openTool(location.hash.slice(1))}
  linkedTool()
  window.addEventListener('hashchange',linkedTool)
  dialog.addEventListener('close',()=>history.replaceState(null,'',location.pathname+location.search))
}
if($('#matches')){
  cards(tools.slice(0,3))
  const field=$('.finder input'),list=$('#matches')
  field.oninput=field.onfocus=()=>{
    const items=match(field.value)
    list.hidden=!field.value.trim()
    list.innerHTML=items.map(([id,title])=>'<button type="button" data-tool="'+id+'">'+title+' →</button>').join('')||'No matches. Try soil or seeds.'
  }
  $('.finder').onfocusout=e=>{if(!e.currentTarget.contains(e.relatedTarget))list.hidden=true}
  const sizes=[[4,8],[3,6],[4,4]],tabs=all('[role=tab]'),gap=$('#gap')
  let selected=0
  function render(){
    const [w,l]=sizes[selected], space=Number(gap.value)
    const rows=Math.floor(w*12/space),cols=Math.floor(l*12/space)
    const scale=210/w, width=l*scale>380?380:l*scale, height=width*w/l
    const step=width*space/(12*l)
    let art='<rect x="'+(200-width/2)+'" y="'+(120-height/2)+'" width="'+width+'" height="'+height+'" rx="7" fill="#79513a" stroke="#cf9767" stroke-width="10"/>'
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      art+='<g transform="translate('+(200+(j-(cols-1)/2)*step)+' '+(120+(i-(rows-1)/2)*step)+') scale('+Math.min(step/48,1.35)+') rotate('+(i*37+j*17)+')"><ellipse rx="18" ry="8" fill="#62954c"/><ellipse ry="17" rx="8" fill="#95c961"/><ellipse rx="11" ry="6" fill="#d5ef91" transform="rotate(45)"/></g>'
    }
    $('#plot').innerHTML=art
    $('#plot').setAttribute('aria-label',rows+' rows of '+cols+' plants')
    $('#inches').textContent=space+' in'
    $('#count').textContent=rows*cols+' plants · '+rows+' rows of '+cols
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>{
      selected=i
      tabs.forEach((el,j)=>{el.setAttribute('aria-selected',String(i===j));el.tabIndex=i===j?0:-1})
      render()
    }
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      const next=tabs[(i+(e.key==='ArrowRight'?1:2))%3]
      next.focus()
      next.click()
    }
  })
  gap.oninput=render
  tabs[0].click()
}
all('main details').forEach(el=>el.ontoggle=()=>{
  if(el.open)el.parentNode.querySelectorAll('details').forEach(other=>{if(other!==el)other.open=false})
})
