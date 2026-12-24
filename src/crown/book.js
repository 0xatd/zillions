import { companions, script, arc, paths, frame } from './chronicle.js';

// This book also runs from a single offline HTML file. No save or WebGL required.
const q = selector => document.querySelector(selector);
const labels={
  gate:'Prologue',cells:'Room 1',kiln:'Room 2 · West',crypt:'Room 2 · East',
  sluice:'Room 3',choir:'Room 4 · Upper',bridge:'Room 4 · Lower',warden:'Room 5',dawn:'Epilogue',
};
const num=n=>String(n).padStart(2,'0');
const order=[...paths.flat(),'dawn'];
function art(key,i) {
  const {file,grid,x,y,size}=frame(key,i);
  return '<div class="still" aria-hidden="true" style="'+
    (grid===2?'aspect-ratio:16/9;':'')+'background-image:url('+file+');background-size:'+size+';background-position:'+
    (1+.98*x)+'% '+(1+.98*y)+'%"></div>';
}
function sheet(key) {
  const m=script[key],n=order.indexOf(key)+1;
  const route=paths.find(path=>path.includes(key));
  const alt=route?.find(k=>k!==key);
  return `<section class="page mission" id="page-${key}" aria-label="${m.title}">
    <header><span>The Last Door &nbsp; / &nbsp; ${labels[key]}</span><span>${m.place}</span></header>
    <div class="heading"><h1><i>${num(n)}</i>${m.title}</h1>
      ${alt?`<a href="#${alt}">Other route &nbsp; · &nbsp; ${script[alt].title} ↗</a>`:''}
    </div>
    <div class="film">${m.shots.map((s,i)=>`<figure>${art(key,i)}
      <figcaption><small><em>${num(n)}${'ABC'[i]}</em> ${['Opening','Turning point','Aftermath'][i]}</small>${s}</figcaption></figure>`).join('')}</div>
    <div class="notes">
      <div><small>${key==='dawn'?'Replay':'Player objective'}</small><p>${m.goal}</p></div>
      <div><small>Fen’s arc</small><p>${m.turn}</p></div>
      <blockquote><small>${m.speaker}</small>“${m.line}”</blockquote>
    </div>
    <div class="folio">Zillions &nbsp; / &nbsp; The Last Door <span>Storyboard ${num(n)} of 09</span></div>
  </section>`;
}

q('#pages').innerHTML=`
  <section class="page cover" id="page-cover">
    <div><small>Zillions &nbsp; / &nbsp; Fen’s story</small>
    <h1>The Last<br>Door</h1>
    <p>Fen saves the last wagon by closing a gate on people who are still knocking. Then he wakes up on their side of it.</p>
    <p class="edition">One siege &nbsp; · &nbsp; Five rooms &nbsp; · &nbsp; A voyage south</p>
    <a class="begin" href="#gate">Begin on the wall →</a></div>
  </section>
  <section class="page arc" id="page-fen">
    <header><span>Character study &nbsp; / &nbsp; Fen</span><span>The ranger of Highmere</span></header>
    <div class="heading"><h1>What did he hear?</h1></div>
    <p class="lede">Three knocks mean someone is alive under the stone. Fen wants to be worthy of the people he saved. He is terrified of what they will think if they learn he heard the woman he left behind.</p>
    <div class="six">${arc.map(([key,i,turn,copy],j)=>`<a href="#${key}">${art(key,i)}<div><small>${num(j+1)} &nbsp; / &nbsp; ${labels[key]}</small><h3>${turn}</h3><p>${copy}</p></div></a>`).join('')}</div>
    <div class="folio">Zillions &nbsp; / &nbsp; The Last Door <span>Fen’s arc</span></div>
  </section>
  <section class="page bond" id="page-hearts">
    <header><span>Three possible companions</span><span>The other side of the door</span></header>
    <div class="heading"><h1>Who pulls Fen to his feet?</h1></div>
    <p class="lede">A single hero joins each escape and stays through all five rooms. Each heard the gate fall. When Fen admits he lied, the same confession gets a different answer.</p>
    <div class="film">${Object.values(companions).map(c=>`<figure>${art('friends',c.panel)}
      <figcaption><small>${c.role}</small><h3>${c.name}</h3>${c.bond}</figcaption>
      <blockquote>“${c.answer}”</blockquote></figure>`).join('')}</div>
    <div class="folio">Zillions &nbsp; / &nbsp; The Last Door <span>Companions</span></div>
  </section>
  ${order.map(sheet).join('')}`;

const pages=[...document.querySelectorAll('.page')];
const index=q('#index');
q('#chapters').innerHTML=`<div><small>Fen’s story</small><a href="#cover">Cover</a><a href="#fen">Fen’s arc</a><a href="#hearts">Companions</a></div>`+
  [['The fall',0,4],['The escape',4,9]].map(([title,a,b])=>`<div><small>${title}</small>${order.slice(a,b).map(key=>
    `<a href="#${key}"><i>${num(order.indexOf(key)+1)}</i> ${script[key].title}</a>`).join('')}</div>`).join('');
q('#index-open').onclick=()=>index.showModal();
index.onclick=e=>{ if (e.target.closest('a') || e.target===index) index.close(); };
q('#progress').innerHTML=order.map(key=>`<a href="#${key}" title="${script[key].title}" aria-label="${script[key].title}"></a>`).join('');
const ref=p=>'#'+p.id.slice(5);
function show() {
  const page=document.getElementById('page-'+location.hash.slice(1)) || pages[0];
  const current=pages.indexOf(page);
  for(const p of pages) p.hidden=p!==page;
  for(const a of document.querySelectorAll('#progress a,#chapters a'))
    a.setAttribute('aria-current',a.hash===ref(page)?'page':'false');
  document.title=(current?page.querySelector('h1').textContent+' · ':'')+'The Last Door';
  q('#previous').href=ref(pages[current-1] || pages.at(-1));
  q('#next').href=ref(pages[current+1] || pages[0]);
  const names={'#cover':'Cover','#fen':'Fen’s arc','#hearts':'Companions','#gate':'Prologue','#dawn':'Epilogue'};
  q('#next').textContent=(names[q('#next').hash] || 'Next board')+' ›';
  window.scrollTo(0,0);
  q('#pages').focus({preventScroll:true});
}
window.addEventListener('hashchange',show);
window.addEventListener('keydown',e=>{
  if (index.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const a=e.key==='ArrowLeft'?q('#previous'):e.key==='ArrowRight'?q('#next'):null;
  if (a) {e.preventDefault();a.click();}
});
show();
