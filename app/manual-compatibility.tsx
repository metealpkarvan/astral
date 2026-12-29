'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Loader2,ArrowLeft,Bookmark,Check} from 'lucide-react';
import {toast} from 'sonner';
import {api} from './forms';
import type {SavedManualPerson} from '@/lib/manual-people';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {calculateChart,degreeLabel,signs,type Profile,type Sky} from '@/lib/astrology';
import {defaultPlaces,type Place} from '@/lib/places';
import {manualAnalysis,manualDailyUpdates,manualPlanetNames,type ManualPlanet,type ManualPersonInput,type ManualAnalysis} from '@/lib/manual-compatibility';
import {FriendCompatibility} from './friend-compatibility';
import {analyzePerson} from './manual-task';
import {dailyWindow} from '@/lib/manual-daily-window';
import {DailyWindowView} from './manual-daily-window';
import {FriendDailyUpdates} from './friend-updates';
import {Portrait,MemberAvatar} from './portrait';
import {useSky} from './use-sky';
import {ManualPeopleList} from './manual-people-list';
const placeLabel=(p:Place)=>`${p.name} · ${p.region?`${p.region}, `:''}${p.country}`;
function ManualPlace({query,onQuery,onSelect}:{query:string;onQuery:(v:string)=>void;onSelect:(p:Place|undefined)=>void}){
 const [remote,setRemote]=useState<Place[]>([]),[error,setError]=useState('');
 const places=[...defaultPlaces,...remote.filter(p=>!defaultPlaces.some(v=>v.name===p.name&&v.latitude===p.latitude))];
 useEffect(()=>{if(query.length<2||query.includes(' · ')||defaultPlaces.some(p=>[p.name,placeLabel(p)].includes(query)))return;
  const controller=new AbortController();const timer=setTimeout(async()=>{try{const response=await fetch(`/api/places?q=${encodeURIComponent(query)}`,{signal:controller.signal,cache:'no-store'});if(!response.ok)throw new Error();const result=await response.json() as Place[];if(!controller.signal.aborted){setRemote(result);setError('');}}catch{if(!controller.signal.aborted)setError('Şehir araması şu anda kullanılamıyor. Bildiğin burçlarla devam edebilirsin.');}},400);
  return()=>{clearTimeout(timer);controller.abort();};
 },[query]);
 function change(value:string){onQuery(value);const matches=places.filter(p=>p.name.toLocaleLowerCase('tr')===value.trim().toLocaleLowerCase('tr')||placeLabel(p)===value);onSelect(matches.length===1?matches[0]:undefined);}
 return <div className="field"><label htmlFor="manual-place">Doğum yeri <small>isteğe bağlı</small></label><input id="manual-place" list="manual-place-options" value={query} onChange={e=>change(e.target.value)} placeholder="Şehir ara veya boş bırak" autoComplete="off"/><datalist id="manual-place-options">{places.map(p=><option key={`${p.name}-${p.latitude}`} value={placeLabel(p)}/>)}</datalist>{error&&<small>{error}</small>}</div>;
}
function SignField({planet,value,onChange}:{planet:ManualPlanet;value:string;onChange:(v:string)=>void}){
 return <div className="field"><label htmlFor={`manual-sign-${manualPlanetNames.indexOf(planet)}`}>{planet==='Yükselen'?'Yükselen burcu':`${planet} burcu`}</label><select id={`manual-sign-${manualPlanetNames.indexOf(planet)}`} value={value} onChange={e=>onChange(e.target.value)}><option value="">Bilmiyorum</option>{signs.map((s,i)=><option key={s.name} value={i}>{s.name}</option>)}</select></div>;
}
export function ManualResultView({result,sky}:{result:ManualAnalysis;sky?:Sky}){
 const root=useRef<HTMLDivElement>(null);
 const own=result.comparison.placements;
 function showPanel(){const target=root.current;if(!target)return;const top=target.getBoundingClientRect().top,height=document.querySelector('.site-header')?.getBoundingClientRect().height||0;if(top<height)window.scrollTo({top:window.scrollY+top-height,behavior:'instant'});}
 return <div className="friend-profile manual-result"><header className="member-profile-header"><MemberAvatar name={result.person.name}/><h1>{result.person.name}</h1><p>Elle girilen bilgilerle karşılaştırma</p><div className="member-three">{own.map((p,i)=><span key={p.key}>{['☉','☽','↑'][i]} {p.theirs||'Bilinmiyor'}</span>)}</div></header>
  <details className="manual-data-note"><summary>Bu analizin dayandığı bilgiler</summary><p>Analiz bu ekranda hesaplanır. Kaydettiğin bilgiler yalnızca hesabında tutulur; kişi arkadaşlarına eklenmez ve bilgiler başkalarıyla paylaşılmaz.</p>{result.person.notes.map(n=><p key={n}>{n}</p>)}</details>
  <Tabs ref={root} defaultValue="compatibility" onValueChange={showPanel} className="friend-profile-tabs"><TabsList variant="line" className="friend-tab-list" aria-label="Manuel analiz bölümleri"><TabsTrigger value="updates">Güncel</TabsTrigger><TabsTrigger value="compatibility">Uyum</TabsTrigger><TabsTrigger value="chart">{result.person.exactChart?'Harita':'Yerleşimler'}</TabsTrigger></TabsList>
   <TabsContent value="compatibility"><FriendCompatibility comparison={result.comparison} name={result.person.name}/></TabsContent>
   <TabsContent value="updates">{result.dailyRange?<DailyWindowView day={result.dailyRange} general={result.comparison.energyRange}/>:result.updates?<><p className="notice">Günlük karşılaştırma, iki kişinin de derecesi bilinen {result.dailyCoverage} başlığına dayanıyor. {result.dailyCoverage<8?'Diğer başlıklar için Uyum sekmesindeki burç yorumunu okuyabilirsin.':''}</p><FriendDailyUpdates partial updates={result.updates} name={result.person.name}/></>:<section className="editorial-empty"><span className="mono-label">{sky?.samples[0]?.date||'GÜNCEL YORUM'}</span>{result.samples?.length?<h2>Bugünün gökyüzü yükleniyor…</h2>:result.windowConflict?<><h2>Eşleşen saat bulunamadı.</h2><p>Tarih, yer, saat aralığı ve burçları birlikte kontrol et. Emin olmadığın alanı boş bırakabilirsin.</p></>:<><h2>Saatini bilmen gerekmiyor.</h2><p>Doğum tarihini gir ve doğum yerini listeden seç. Uyan saatleri karşılaştırıp günlük uyum aralığınızı gösterelim. Bildiğin gezegen derecelerini de elle girebilirsin.</p></>}</section>}</TabsContent>
   <TabsContent value="chart">{result.person.exactChart?<Portrait chart={result.person.exactChart} friend/>:<><div className="editorial-title"><span className="mono-label">BİLDİĞİN YERLEŞİMLER</span><h2>Bilinen burçlar.</h2><p>Derece eksikse harita çemberi tahmin edilmez. Yükselen burcu biliniyorsa evler Whole Sign yöntemine göre gösterilir.</p></div><table className="manual-placement-table"><thead><tr><th scope="col">Yerleşim</th><th scope="col">Burç / derece</th><th scope="col">Ev</th></tr></thead><tbody>{result.person.placements.map(p=><tr key={p.name}><th scope="row">{p.glyph} {p.name}<small>{p.source==='entered'?'Elle girdin':p.source==='calculated'?'Doğum bilgisiyle hesaplandı':'Tarih aralığında değişmiyor'}</small></th><td>{p.longitude===null?signs[p.sign].name:degreeLabel(p.longitude)}{p.longitude===null&&<small>Derece bilinmiyor</small>}</td><td>{p.house||'—'}</td></tr>)}</tbody></table></>}</TabsContent>
  </Tabs>
 </div>;
}
export function ManualCompatibility({profile,initialSky,onSetup}:{profile:Profile|null;initialSky:Sky;onSetup:()=>void}){
 const [dayPart,setDayPart]=useState('');
 const [name,setName]=useState(''),[birthDate,setDate]=useState(''),[birthTime,setTime]=useState(''),[query,setQuery]=useState(''),[place,setPlace]=useState<Place|undefined>(),[utcOffset,setOffset]=useState('');
 const [known,setKnown]=useState<Partial<Record<ManualPlanet,string>>>({}),[degrees,setDegrees]=useState<Partial<Record<ManualPlanet,string>>>({}),[submitted,setSubmitted]=useState<{input:ManualPersonInput;chart?:ReturnType<typeof calculateChart>;analysis?:ManualAnalysis}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [people,setPeople]=useState<SavedManualPerson[]>([]),[listBusy,setListBusy]=useState(true),[storeError,setStoreError]=useState(''),[saving,setSaving]=useState(false),[deleting,setDeleting]=useState(''),[recordId,setRecordId]=useState<string|null>(null),[deleteTarget,setDeleteTarget]=useState<SavedManualPerson|null>(null);
 const task=useRef<AbortController|null>(null);
 useEffect(()=>()=>task.current?.abort(),[profile]);
 const writeId=useRef<string|null>(null);
 useEffect(()=>{const controller=new AbortController();fetch('/api/manual-people',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async r=>{const data=await r.json() as SavedManualPerson[] & {error?:string};if(!r.ok)throw new Error(data.error||'Kaydedilen kişiler yüklenemedi.');return data as SavedManualPerson[];}).then(data=>{if(!controller.signal.aborted)setPeople(data);}).catch(e=>{if(!controller.signal.aborted)setStoreError(e instanceof Error?e.message:'Kaydedilen kişiler yüklenemedi.');}).finally(()=>{if(!controller.signal.aborted)setListBusy(false);});return()=>controller.abort();},[]);
 const {sky,current,error:skyError,retry}=useSky('daily',initialSky);
 const chart=useMemo(()=>{try{return profile?calculateChart(profile):null;}catch{return null;}},[profile]);
 const analysis=useMemo(()=>{try{if(!submitted||!chart)return null;return submitted.analysis&&submitted.chart===chart?submitted.analysis:manualAnalysis(chart,submitted.input);}catch{return null;}},[submitted,chart]);
 const result=useMemo(()=>analysis&&chart?{...analysis,
  dailyRange:dailyWindow(chart,analysis.comparison,analysis.samples,current?sky:undefined),
  ...manualDailyUpdates(chart,analysis.person,analysis.comparison,current?sky:undefined)}:null,[analysis,chart,sky,current]);
 function input():ManualPersonInput{return {name,...(birthDate&&place&&!birthTime&&dayPart!==''&&!Object.values(degrees).some(Boolean)?{dayPart:Number(dayPart)}:{}),...(birthDate?{birthDate}:{}),...(birthTime?{birthTime}:{}),...(place?{location:{name:place.name,latitude:place.latitude,longitude:place.longitude,timezone:place.timezone}}:{}),...(utcOffset?{utcOffset:Number(utcOffset)}:{}),signs:Object.fromEntries(manualPlanetNames.filter(p=>known[p]!==undefined&&known[p]!=='').map(p=>[p,Number(known[p])])),degrees:Object.fromEntries(manualPlanetNames.filter(p=>degrees[p]!==undefined&&degrees[p]!=='').map(p=>[p,Number(degrees[p])]))};}
 async function analyze(data:ManualPersonInput){
  if(!chart)return;
  task.current?.abort();
  const controller=task.current=new AbortController();
  setError('');setBusy(true);
  try {
   const analysis=await analyzePerson(chart,data,controller.signal);
   if(controller.signal.aborted)return;
   setSubmitted({input:data,chart,analysis});
   window.scrollTo({top:0,behavior:'instant'});
  } catch(e){
   if(!controller.signal.aborted){
    setSubmitted(null);
    setError(e instanceof Error?('issues' in e?'Girdiğin tarih, saat veya dereceyi kontrol et.':e.message):'Bilgileri kontrol et.');
   }
  } finally {
   if(task.current===controller){task.current=null;setBusy(false);}
  }
 }
 function submit(e:React.FormEvent){e.preventDefault();void analyze(input());}
 function fill(data:ManualPersonInput){setDayPart(data.dayPart===undefined?'':String(data.dayPart));setName(data.name||'');setDate(data.birthDate||'');setTime(data.birthTime||'');setQuery(data.location?.name||'');setPlace(data.location?{...data.location,country:'',region:''}:undefined);setOffset(data.utcOffset===undefined?'':String(data.utcOffset));setKnown(Object.fromEntries(Object.entries(data.signs||{}).map(([p,v])=>[p,String(v)])));setDegrees(Object.fromEntries(Object.entries(data.degrees||{}).map(([p,v])=>[p,String(v)])));setError('');setStoreError('');setDeleteTarget(null);}
 function open(person:SavedManualPerson){fill(person.input);setRecordId(person.id);writeId.current=person.id;void analyze(person.input);}
 function newPerson(){task.current?.abort();fill({});setRecordId(null);writeId.current=null;setSubmitted(null);window.scrollTo({top:0,behavior:'instant'});}
 async function savePerson(data:ManualPersonInput){if(saving)return;setSaving(true);setStoreError('');const id=writeId.current||crypto.randomUUID();writeId.current=id;try{const person=await api<SavedManualPerson>(`manual-people/${id}`,'PUT',data);setPeople(prev=>[person,...prev.filter(p=>p.id!==id)]);setRecordId(id);fill(person.input);if(submitted)setSubmitted({...submitted,input:person.input});toast.success('Kişi hesabına kaydedildi.');}catch(e){setStoreError(e instanceof Error?e.message:'Kişi kaydedilemedi.');}finally{setSaving(false);}}
 async function removePerson(person:SavedManualPerson){setDeleting(person.id);setStoreError('');try{await api(`manual-people/${person.id}`,'DELETE');setPeople(prev=>prev.filter(p=>p.id!==person.id));if(recordId===person.id)newPerson();setDeleteTarget(null);toast.success('Kayıt silindi.');}catch(e){setStoreError(e instanceof Error?e.message:'Kayıt silinemedi.');}finally{setDeleting('');}}
 const currentInput=submitted?.input||input(),stored=people.find(p=>p.id===recordId),isStored=!!stored&&JSON.stringify(stored.input)===JSON.stringify(currentInput);
 const library=<section className="manual-library"><div className="manual-library-heading"><h2>Kaydedilen kişiler</h2><button className="editorial-link" disabled={saving||!!deleting} onClick={newPerson}>Yeni kişi +</button></div>{listBusy?<p className="tiny-note" role="status">Kayıtların yükleniyor…</p>:people.length?<ManualPeopleList people={people} disabled={busy||saving||!!deleting} onOpen={open} onDelete={setDeleteTarget}/>:<p className="tiny-note">Henüz kişi kaydetmedin. Bilgileri girdikten sonra “Kişiyi kaydet” seçeneğini kullan.</p>}{deleteTarget&&<div className="manual-delete-confirm" role="alert"><p>{deleteTarget.input.name||'Bu kişi'} kaydını silmek istiyor musun?</p><div><button className="button" disabled={!!deleting} onClick={()=>void removePerson(deleteTarget)}>Kaydı sil</button><button className="button text" disabled={!!deleting} onClick={()=>setDeleteTarget(null)}>Vazgeç</button></div></div>}{storeError&&<p className="error" role="alert">{storeError}</p>}</section>;
 const saveButton=<button type="button" className="button manual-save-button" disabled={listBusy||saving||busy||!!deleting||isStored} onClick={()=>void savePerson(currentInput)}>{saving?<Loader2 className="spin" size={17}/>:isStored?<Check size={17}/>:<Bookmark size={17}/>} {saving?'Kaydediliyor…':isStored?'Hesabında kayıtlı':stored?'Kaydı güncelle':'Kişiyi kaydet'}</button>;
 if(!chart)return <>{library}<section className="editorial-empty"><span className="mono-label">MANUEL UYUM</span><h2>Önce kendi haritanı ekle.</h2><p>Girdiğin kişiyi kendi kayıtlı haritanla karşılaştıracağız. Karşı tarafın hesabı veya arkadaşlık isteği gerekmiyor.</p><button className="deep-button" onClick={onSetup}>KENDİ PROFİLİMİ TAMAMLA</button></section></>;
 if(result&&busy)return <>{library}<p role="status" className="loading"><Loader2 size={17} className="spin"/>Uyum hesaplanıyor…</p></>;
 if(result)return <>{library}<div className="manual-result-actions"><button className="back-link" disabled={saving||!!deleting} onClick={()=>setSubmitted(null)}><ArrowLeft size={18}/>Bilgileri düzenle</button>{saveButton}</div>{skyError&&<button className="editorial-link" onClick={retry}>Günlük veriler alınamadı · Tekrar dene</button>}<ManualResultView result={result} sky={sky}/></>;
 return <>{library}<section className="manual-compatibility"><div className="editorial-title"><span className="mono-label">ARKADAŞ OLMADAN KARŞILAŞTIR</span><h1>Bildiğin bilgiler yeter.</h1><p>Doğum bilgilerini, bildiğin burçları veya ikisini birlikte gir. Her alan isteğe bağlı; bildiğin tek bir yerleşimle de başlayabilirsin.</p></div><form onSubmit={submit} onChange={()=>task.current?.abort()} aria-busy={busy}>
  <div className="field"><label htmlFor="manual-name">Bu kişiye ne diyelim? <small>isteğe bağlı</small></label><input id="manual-name" value={name} maxLength={60} onChange={e=>setName(e.target.value)} placeholder="İsim veya bir takma ad" autoComplete="off"/></div>
  <div className="form-grid space-top"><div className="field"><label htmlFor="manual-date">Doğum tarihi <small>isteğe bağlı</small></label><input id="manual-date" type="date" value={birthDate} onChange={e=>setDate(e.target.value)} min="1900-01-01" max={new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'})}/></div><div className="field"><label htmlFor="manual-time">Doğum saati <small>isteğe bağlı</small></label><input id="manual-time" type="time" value={birthTime} onChange={e=>setTime(e.target.value)}/><small>Bilmiyorsan boş bırak.</small></div></div>
  <ManualPlace query={query} onQuery={setQuery} onSelect={setPlace}/>{place&&<p className="tiny-note">✓ {place.name} · {place.timezone}</p>}
  {!birthTime&&!Object.values(degrees).some(Boolean)&&<div className="field space-top">
   {place&&birthDate?<><label htmlFor="manual-part">Yaklaşık doğum zamanı <small>isteğe bağlı</small></label>
    <select id="manual-part" value={dayPart} onChange={e=>setDayPart(e.target.value)}>
     <option value="">Bilmiyorum · Tüm gün</option>
     <option value="0">Gece · 00.00–05.59</option><option value="1">Sabah · 06.00–11.59</option>
     <option value="2">Öğleden sonra · 12.00–17.59</option><option value="3">Akşam · 18.00–23.59</option>
    </select><small>Güncel sekmesinde bu saatlere göre günlük uyum aralığını görebilirsin. Yükseleni biliyorsan aşağıdan seçerek aralığı daraltabilirsin.</small></>:<small>Saatini bilmiyorsan günlük uyum için tarih girip doğum yerini listeden seçmen yeterli.</small>}
  </div>}
  <div className="manual-known"><h3>Bildiğin burçlar</h3><p>Saati bilmesen de Ayını ve yükselenini seçebilirsin. Seçtiklerin doğum bilgisiyle hesaplanan burçtan farklıysa senin seçimin kullanılır.</p><div className="form-grid">{manualPlanetNames.slice(0,3).map(p=><SignField key={p} planet={p} value={known[p]||''} onChange={v=>setKnown(k=>({...k,[p]:v}))}/>)}</div></div>
  <details className="manual-extra"><summary>Diğer bildiğin gezegen burçları</summary><div className="form-grid">{manualPlanetNames.slice(3).map(p=><SignField key={p} planet={p} value={known[p]||''} onChange={v=>setKnown(k=>({...k,[p]:v}))}/>)}</div></details>
  <details className="manual-extra"><summary>Dereceleri biliyorsan ekle</summary><p>Burcun içindeki derece, 0 ile 29,99 arasındadır. Önce ilgili gezegenin burcunu seç. Derece eklemek zorunlu değil.</p><div className="form-grid">{manualPlanetNames.map(p=><div className="field" key={p}><label htmlFor={`manual-degree-${manualPlanetNames.indexOf(p)}`}>{p} derecesi</label><input id={`manual-degree-${manualPlanetNames.indexOf(p)}`} type="number" step="0.01" min={0} max={29.99} value={degrees[p]||''} onChange={e=>setDegrees(d=>({...d,[p]:e.target.value}))} placeholder="Bilinmiyor"/></div>)}</div></details>
  <details className="manual-extra"><summary>Saat dilimi geçişi için UTC farkı</summary><div className="field"><label htmlFor="manual-offset">UTC farkı (dakika)</label><input id="manual-offset" type="number" min={-840} max={840} value={utcOffset} onChange={e=>setOffset(e.target.value)} placeholder="Yalnızca saat iki kez yaşanmışsa, örn. 180"/></div></details>
  {error&&<p className="error" role="alert">{error}</p>}<button className="deep-button" disabled={busy}>{busy&&<Loader2 size={17} className="spin"/>}{busy?'HESAPLANIYOR…':'UYUMUMUZU GÖR'}</button>{saveButton}<p className="tiny-note">Analiz için kayıt zorunlu değil. “Kişiyi kaydet” seçeneğiyle bilgileri hesabında saklayabilir, daha sonra düzenleyebilir veya silebilirsin. Bu bilgiler diğer üyelerle paylaşılmaz.</p>
 </form></section></>;
}
