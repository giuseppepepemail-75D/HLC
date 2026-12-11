import {COLORS} from './engine.mjs';
export const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const base = document.querySelector('meta[name="hlc-base"]').content;
export const statusBadge = (config,status) => `<span class="badge ${COLORS[status]??'neutral'}"><span class="status-dot" aria-hidden="true"></span>${escape(config.statusLabels[status]??'Da configurare')}</span>`;
export const dateLabel = value => value ? new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)) : '';
export function focusHeading() { const h=document.querySelector('#main h1'); if(h){h.tabIndex=-1;h.focus({preventScroll:true});} }
export async function request(action, {method='GET',body,csrf,signal}={}) {
  const headers={Accept:'application/json'};
  if(body) headers['Content-Type']='application/json';
  if(csrf) headers['X-CSRF-Token']=csrf;
  let response;
  try { response=await fetch(base+'config.json',{headers,cache:'no-cache',signal}); /* versione GitHub: contenuti nel file config.json */ }
  catch(e) { throw new Error('Connessione non disponibile. Controlla la rete e riprova.'); }
  let data; try { data=await response.json(); } catch(e){throw new Error('Il servizio non è disponibile. Riprova tra poco.');}
  if(!response.ok){const e=new Error(data.error??'Operazione non riuscita.'); e.status=response.status;e.code=data.code;throw e;}
  return data;
}
