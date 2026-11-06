'use client';
import {useId,useState} from 'react';
import {ChevronRight} from 'lucide-react';
import {tarotDeck,type Draw} from '@/lib/tarot';
import type {TarotInterpretation} from '@/lib/tarot-reading';
import {matchesLibrarySearch} from '@/lib/library-search';
import {LibrarySearch} from './library-tools';

export type SavedReading={id:string;createdAt:string;draws:Draw[];topic:string;intention:string;interpretation?:TarotInterpretation};
const topicLabels:Record<string,string>={general:'Genel',love:'İlişkiler',career:'İş & hedefler'};
export function SavedTarotList({readings,onOpen}:{readings:SavedReading[];onOpen:(reading:SavedReading)=>void}){
 const [query,setQuery]=useState(''),[topic,setTopic]=useState('all'),[count,setCount]=useState('all');
 const id=useId();
 const filtered=readings.filter(r=>(topic==='all'||r.topic===topic)&&(count==='all'||r.draws.length===Number(count))&&matchesLibrarySearch(query,[r.intention,topicLabels[r.topic]||'Genel',...r.draws.map(d=>tarotDeck[d.id].name)]));
 const hasFilters=!!query||topic!=='all'||count!=='all';
 function clear(){setQuery('');setTopic('all');setCount('all');}
 return <>{(readings.length>1||hasFilters)&&<div className="library-toolbar"><LibrarySearch label="Tarot arşivinde ara" placeholder="Kart adı veya merak ettiğin konu…" value={query} onChange={setQuery}/><div className="library-filter-grid"><div className="field"><label htmlFor={`${id}-topic`}>Konu</label><select id={`${id}-topic`} value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">Tüm konular</option><option value="general">Genel</option><option value="love">İlişkiler</option><option value="career">İş & hedefler</option></select></div><div className="field"><label htmlFor={`${id}-count`}>Açılım</label><select id={`${id}-count`} value={count} onChange={e=>setCount(e.target.value)}><option value="all">Tüm açılımlar</option><option value="1">Tek kart</option><option value="3">Üç kart</option></select></div></div><p className="library-result-count" role="status">{filtered.length} / {readings.length} açılım{hasFilters&&<button type="button" className="editorial-link" onClick={clear}>Filtreleri temizle</button>}</p></div>}
  <div className="saved-list">{filtered.map(r=><button type="button" className="panel saved-row" key={r.id} onClick={()=>onOpen(r)}><div><small>{new Date(r.createdAt).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'})} · {r.draws.length===1?'Tek kart':'Üç kart'} · {topicLabels[r.topic]||'Genel'}</small><strong>{r.draws.map(d=>tarotDeck[d.id].name).join(' · ')}</strong><small>{r.intention||'Genel açılım'}</small></div><ChevronRight size={17}/></button>)}</div>
  {!filtered.length&&<p className="tiny-note">Bu filtrelerle eşleşen açılım yok. Başka bir kart adı deneyebilir veya filtreleri temizleyebilirsin.</p>}
 </>;
}
