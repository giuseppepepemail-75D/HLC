import {evaluateAll} from './engine.mjs';
import {escape as e,base,statusBadge,dateLabel,focusHeading,request} from './ui.mjs';
const main=document.querySelector('#main');
const preview=document.querySelector('meta[name="hlc-preview"]').content==='1';
let snapshot,view='funnel',stage='questions',step=0,answers={},productId,criterionId='district',networkBlocked=false,loadError='',busy=false;
const config=()=>snapshot.config;
const progress=()=>`<ol class="step-track" aria-label="Avanzamento">${config().criteria.map((c,i)=>`<li class="${i<step?'done':i===step?'current':''}" ${i===step?'aria-current="step"':''}><span>${i+1}</span><small>${e(c.label)}</small></li>`).join('')}</ol>`;
const previewNotice=()=>preview?`<div class="preview-notice"><strong>Anteprima della bozza</strong> · Le modifiche non sono ancora pubblicate.${snapshot.issues?.length?`<p>${e(snapshot.issues.join(' '))}</p>`:''}</div>`:'';

async function load() {
  if(busy)return; busy=true; main.innerHTML='<div class="loading" role="status">Caricamento…</div>';
  try {
    snapshot=await request(preview?'preview':'config');
    networkBlocked=false;loadError='';answers={};step=0;stage='questions';
    productId=snapshot.config.products[0]?.id;
    document.querySelector('#version').textContent=`${preview?'':'Versione '}${snapshot.version}${snapshot.publishedAt?' · '+dateLabel(snapshot.publishedAt):''}`;
  }catch(error){networkBlocked=true;loadError=error.message;}
  finally{busy=false;render();}
}

function renderQuestion(){
  const c=config().criteria[step];
  return `<section class="wizard">${progress()}<div class="question-card"><p class="eyebrow">${step+1} / ${config().criteria.length}</p><h1>${e(c.label)}</h1><fieldset class="options ${c.options.length>4?'many':''}"><legend class="sr-only">${e(c.label)}</legend>${c.options.map(o=>`<label class="option ${answers[c.id]===o.id?'selected':''}"><input type="radio" name="answer" value="${e(o.id)}" ${answers[c.id]===o.id?'checked':''}><span>${e(o.label)}</span><span class="option-mark" aria-hidden="true"></span></label>`).join('')}</fieldset><div class="wizard-actions"><button class="button ghost" data-action="back" ${step?'':'disabled'}>← Indietro</button><button class="button primary" data-action="next" ${answers[c.id]?'':'disabled'}>${step===config().criteria.length-1?'Riepilogo':'Avanti'} <span aria-hidden="true">→</span></button></div></div></section>`;
}
function profileSummary(editable=true){
  return `<dl class="profile-summary">${config().criteria.map((c,i)=>`<div><dt>${e(c.label)}</dt><dd>${e(c.options.find(o=>o.id===answers[c.id])?.label??'Non selezionato')}${editable?`<button class="text-button" data-edit="${i}" aria-label="Modifica ${e(c.label)}">Modifica</button>`:''}</dd></div>`).join('')}</dl>`;
}
function renderReview(){
  return `<section class="review"><h1>Riepilogo</h1>${profileSummary()}<div class="wizard-actions"><button class="button ghost" data-action="last">← Indietro</button><button class="button primary" data-action="results">Risultati →</button></div></section>`;
}
function renderResults(){
  const results=evaluateAll(config(),answers); const count=s=>results.filter(r=>r.status===s).length;
  return `<section><div class="section-heading"><div><h1>Risultati</h1></div><button class="button ghost" data-action="new">Ricomincia</button></div><details class="profile-fold"><summary>Modifica profilo</summary>${profileSummary()}</details><div class="result-counts"><span class="count green"><strong>${count('recommended')}</strong>${e(config().statusLabels.recommended)}</span><span class="count amber"><strong>${count('usable')}</strong>${e(config().statusLabels.usable)}</span><span class="count red"><strong>${count('not_recommended')}</strong>${e(config().statusLabels.not_recommended)}</span></div><div class="results">${results.map(r=>`<article class="result-card ${r.status??'incomplete'}"><div class="result-top"><h2>${e(r.product.name)}</h2>${statusBadge(config(),r.status)}</div>${r.association||r.secondLine?`<div class="modifiers">${r.association?`<span>${e(config().statusLabels.combination)}</span>`:''}${r.secondLine?`<span>${e(config().statusLabels.second_line)}</span>`:''}</div>`:''}<details class="result-detail"><summary>Dettagli <span aria-hidden="true">+</span></summary><p class="reason">${e(r.reasons.join(' · '))}</p><dl>${r.details.map(d=>`<div><dt>${e(d.criterion)}<small>${e(d.option)}</small></dt><dd>${statusBadge(config(),d.status)}</dd></div>`).join('')}</dl><button class="text-button" data-product="${e(r.product.id)}">Scheda prodotto →</button></details></article>`).join('')}</div></section>`;
}
function renderProducts(){
  const p=config().products.find(p=>p.id===productId)??config().products[0];
  if(!p)return '<h1>Prodotti</h1><p>Nessun prodotto attivo.</p>';
  return `<section><h1>Prodotti</h1><label class="select-label" for="product-select">Prodotto</label><select id="product-select" class="wide-select">${config().products.map(p2=>`<option value="${e(p2.id)}" ${p2.id===p.id?'selected':''}>${e(p2.name)}</option>`).join('')}</select><div class="profile-grid">${config().criteria.map(c=>`<article class="matrix-card"><h2>${e(c.label)}</h2><dl>${c.options.map(o=>`<div><dt>${e(o.label)}</dt><dd>${statusBadge(config(),p.rules[c.id][o.id])}</dd></div>`).join('')}</dl></article>`).join('')}</div></section>`;
}
function renderMatrices(){
  const c=config().criteria.find(c=>c.id===criterionId);
  return `<section><h1>Matrici</h1><label class="select-label" for="criterion-select">Criterio</label><select id="criterion-select" class="wide-select">${config().criteria.map(c2=>`<option value="${e(c2.id)}" ${c2.id===c.id?'selected':''}>${e(c2.label)}</option>`).join('')}</select><div class="table-scroll" tabindex="0" role="region" aria-label="Matrice ${e(c.label)}"><table class="matrix-table"><caption>${e(c.label)}</caption><thead><tr><th scope="col">Prodotto</th>${c.options.map(o=>`<th scope="col">${e(o.label)}</th>`).join('')}</tr></thead><tbody>${config().products.map(p=>`<tr><th scope="row">${e(p.name)}</th>${c.options.map(o=>`<td>${statusBadge(config(),p.rules[c.id][o.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
function render(){
  document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(networkBlocked||!navigator.onLine){main.innerHTML=`<section class="empty-state"><p class="eyebrow">CONNESSIONE NECESSARIA</p><h1>Riprendiamo quando sei online</h1><p>${e(loadError||'Ricollegati per avviare una consultazione con le configurazioni aggiornate.')}</p><button class="button primary" data-action="retry">Riprova</button></section>`;return;}
  if(!snapshot)return;
  main.innerHTML=previewNotice()+(view==='products'?renderProducts():view==='matrices'?renderMatrices():stage==='questions'?renderQuestion():stage==='review'?renderReview():renderResults());
}
document.addEventListener('click',async event=>{
  const b=event.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.view){view=b.dataset.view;render();focusHeading();return;}
  if(b.dataset.edit!==undefined){view='funnel';step=Number(b.dataset.edit);stage='questions';render();focusHeading();return;}
  if(b.dataset.product){productId=b.dataset.product;view='products';render();focusHeading();return;}
  switch(b.dataset.action){
    case 'new':view='funnel';await load();focusHeading();break;
    case 'retry':view='funnel';await load();focusHeading();break;
    case 'next':if(!answers[config().criteria[step].id])return;if(step===config().criteria.length-1)stage='review';else step++;render();focusHeading();break;
    case 'back':if(step)step--;render();focusHeading();break;
    case 'last':step=config().criteria.length-1;stage='questions';render();focusHeading();break;
    case 'results':if(config().criteria.every(c=>c.options.some(o=>o.id===answers[c.id]))){stage='results';render();focusHeading();}break;
  }
});
document.addEventListener('change',event=>{
  const t=event.target;
  if(t.name==='answer'){answers[config().criteria[step].id]=t.value;document.querySelectorAll('.option').forEach(l=>l.classList.toggle('selected',l.querySelector('input').checked));document.querySelector('[data-action="next"]').disabled=false;}
  if(t.id==='product-select'){productId=t.value;render();document.querySelector('#product-select').focus();}
  if(t.id==='criterion-select'){criterionId=t.value;render();document.querySelector('#criterion-select').focus();}
});
window.addEventListener('offline',()=>{networkBlocked=true;document.querySelector('#connection').hidden=false;render();});
window.addEventListener('online',()=>{document.querySelector('#connection').hidden=true;render();});
let installEvent;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;document.querySelector('#install').hidden=false;});
document.querySelector('#install').addEventListener('click',async()=>{if(installEvent){await installEvent.prompt();installEvent=null;document.querySelector('#install').hidden=true;}});
load();
