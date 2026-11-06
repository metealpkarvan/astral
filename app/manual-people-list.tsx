'use client';
import {useState} from 'react';
import {Trash2} from 'lucide-react';
import {signs} from '@/lib/astrology';
import {manualPlanetNames} from '@/lib/manual-compatibility';
import type {SavedManualPerson} from '@/lib/manual-people';
import {matchesLibrarySearch} from '@/lib/library-search';
import {LibrarySearch} from './library-tools';

export function ManualPeopleList({people,disabled,onOpen,onDelete}:{people:SavedManualPerson[];disabled:boolean;onOpen:(person:SavedManualPerson)=>void;onDelete:(person:SavedManualPerson)=>void}){
 const [query,setQuery]=useState('');
 const filtered=people.filter(p=>matchesLibrarySearch(query,[p.input.name||'Manuel kişi',p.input.birthDate||'',...manualPlanetNames.flatMap(n=>p.input.signs?.[n]===undefined?[]:[`${n} ${signs[p.input.signs[n]!].name}`])]));
 return <>{(people.length>1||query)&&<div className="library-toolbar"><LibrarySearch label="Kaydedilen kişilerde ara" placeholder="İsim veya bildiğin bir burç…" value={query} onChange={setQuery}/><p className="library-result-count" role="status">{filtered.length} / {people.length} kişi{query&&<button type="button" className="editorial-link" onClick={()=>setQuery('')}>Aramayı temizle</button>}</p></div>}
  <div className="manual-saved-list">{filtered.map(p=><div key={p.id} className="manual-saved-row"><button type="button" className="manual-open-person" disabled={disabled} onClick={()=>onOpen(p)}><strong>{p.input.name||'Manuel kişi'}</strong><small>{manualPlanetNames.slice(0,3).filter(n=>p.input.signs?.[n]!==undefined).map(n=>`${n}: ${signs[p.input.signs![n]!].name}`).join(' · ')||p.input.birthDate||'Bilinen yerleşimler'}</small></button><button type="button" className="manual-delete-person" aria-label={`${p.input.name||'Manuel kişi'} kaydını sil`} disabled={disabled} onClick={()=>onDelete(p)}><Trash2 size={17}/></button></div>)}</div>
  {!filtered.length&&<p className="tiny-note">Bu aramayla eşleşen kişi yok. Bir isim veya burç deneyebilirsin.</p>}
 </>;
}
