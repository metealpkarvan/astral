'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {z} from 'zod';
import {Loader2,MapPin,Check,Info} from 'lucide-react';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Checkbox} from '@/components/ui/checkbox';
import {profileSchema,calculateChart,type Profile,type Chart} from '@/lib/astrology';
import {defaultPlaces,type Place} from '@/lib/places';
import {matchesLibrarySearch} from '@/lib/library-search';
export {api} from '@/lib/api-client';
export function Pick({value,onChange,options,label,id}:{value:string;id?:string;onChange:(v:string)=>void;options:{value:string;label:string}[];label:string}){return <Select value={value} onValueChange={onChange}><SelectTrigger id={id} aria-label={label}><SelectValue/></SelectTrigger><SelectContent position="popper">{options.map(x=><SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}</SelectContent></Select>}
const readingSchema=profileSchema.extend({lastName:z.string().max(60)});
const initial:Partial<Profile>={firstName:'',lastName:'',birthDate:'',birthTime:'',place:'',latitude:undefined,longitude:undefined,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified'};
type ProfileFormProps={profile:Profile|null;onCalculate?:(c:Chart,p:Profile)=>void;onSave?:(p:Profile)=>Promise<void>;signedIn?:boolean;profileMode?:boolean;readingMode?:boolean;wrappedMode?:boolean;onPreview?:(p:Partial<Profile>)=>void};
export function ProfileForm(props:ProfileFormProps){return <ProfileFields key={JSON.stringify(props.profile)} {...props}/>;}
function ProfileFields({profile,onCalculate,onSave,signedIn=false,profileMode=false,readingMode=false,wrappedMode=false,onPreview}:ProfileFormProps){
 const id=useId(),errorRef=useRef<HTMLDivElement>(null);
 const [form,setForm]=useState<Partial<Profile>>({...initial,...profile}),[unknown,setUnknown]=useState(profile?.birthTime===null),[consent,setConsent]=useState(!!profile);
 const [query,setQuery]=useState(profile?.place||''),[locationOpen,setLocationOpen]=useState(false),[activeOption,setActiveOption]=useState(-1);
 const [search,setSearch]=useState<{query:string;places:Place[];busy:boolean;error:string}>({query:'',places:[],busy:false,error:''});
 const [manual,setManual]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[utcOffset,setUtcOffset]=useState(profile?.utcOffset===undefined?'':String(profile.utcOffset));
 const local=query.trim().length<2?defaultPlaces.slice(0,7):defaultPlaces.filter(p=>matchesLibrarySearch(query,[p.name,p.region||'',p.country]));
 const remote=search.query===query?search:null;
 const places=[...local,...(remote?.places||[]).filter(p=>!local.some(v=>v.name===p.name&&v.country===p.country))];
 useEffect(()=>{
  if(!locationOpen||query.trim().length<2)return;
  const controller=new AbortController();
  const timer=setTimeout(async()=>{
   setSearch({query,places:[],busy:true,error:''});
   try{const response=await fetch(`/api/places?q=${encodeURIComponent(query.trim())}`,{signal:controller.signal});if(!response.ok)throw new Error('Şehir araması tamamlanamadı. Yerel seçenekleri kullanabilir veya koordinatları elle girebilirsin.');const results=await response.json() as Place[];if(!controller.signal.aborted)setSearch({query,places:results,busy:false,error:''});}
   catch{if(!controller.signal.aborted)setSearch({query,places:[],busy:false,error:'Şehir araması tamamlanamadı. Yerel seçenekleri kullanabilir veya koordinatları elle girebilirsin.'});}
  },450);
  return()=>{clearTimeout(timer);controller.abort();};
 },[query,locationOpen]);
 useEffect(()=>{if(onPreview)onPreview({...form,birthTime:unknown?null:form.birthTime})},[form,unknown,onPreview]);
 const set=(key:keyof Profile,value:unknown)=>setForm(f=>({...f,[key]:value}));
 function selectPlace(place:Place){setForm(f=>({...f,place:place.name,latitude:place.latitude,longitude:place.longitude,timezone:place.timezone}));setQuery(place.name);setLocationOpen(false);setActiveOption(-1);}
 async function submit(event:React.FormEvent){
  event.preventDefault();setError('');setBusy(true);setLocationOpen(false);
  try{
   if(form.latitude===undefined||form.longitude===undefined)throw new Error('Doğum yerini listeden seç veya koordinatları elle gir.');
   if(!consent)throw new Error('Devam etmek için doğum bilgilerini kullanmamıza izin vermelisin.');
   const data=(readingMode?readingSchema:profileSchema).parse({...form,birthTime:unknown?null:form.birthTime,consent:true,...(utcOffset?{utcOffset:Number(utcOffset)}:{})});
   const chart=calculateChart(data);if(onSave&&signedIn)await onSave(data);onCalculate?.(chart,data);
  }catch(e){const message=e instanceof Error?('issues' in e?'İsim, doğum tarihi, saat ve konum alanlarını kontrol et.':e.message):'Bilgilerini kontrol edip yeniden dene.';setError(message);if(message.includes('UTC'))setManual(true);requestAnimationFrame(()=>errorRef.current?.focus());}
  finally{setBusy(false);}
 }
 const fieldId=(name:string)=>`${id}-${name}`;
 return <form onSubmit={submit} aria-busy={busy}>
  <div className="form-grid"><div className="field"><label htmlFor={fieldId('first-name')}>İsim</label><input id={fieldId('first-name')} name="given-name" value={form.firstName||''} onChange={e=>set('firstName',e.target.value)} required maxLength={60} autoComplete="given-name"/></div>{!wrappedMode&&<div className="field"><label htmlFor={fieldId('last-name')}>Soyisim{readingMode?' (isteğe bağlı)':''}</label><input id={fieldId('last-name')} name="family-name" value={form.lastName||''} onChange={e=>set('lastName',e.target.value)} required={!readingMode} maxLength={60} autoComplete="family-name"/></div>}<div className="field"><label htmlFor={fieldId('birth-date')}>Doğum tarihi</label><input id={fieldId('birth-date')} name="bday" type="date" value={form.birthDate||''} onChange={e=>set('birthDate',e.target.value)} min="1900-01-01" max={new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'})} required autoComplete="bday"/></div><div className="field"><label htmlFor={fieldId('birth-time')}>Doğum saati</label><input id={fieldId('birth-time')} name="birth-time" type="time" value={form.birthTime||''} onChange={e=>set('birthTime',e.target.value)} disabled={unknown} required={!unknown}/></div></div>
  <label className="check-field"><Checkbox checked={unknown} onCheckedChange={v=>setUnknown(v===true)}/>Doğum saatimi bilmiyorum</label>
  <div className="field"><label htmlFor={fieldId('birth-place')}>Doğum yeri</label><input id={fieldId('birth-place')} name="birth-place" role="combobox" aria-autocomplete="list" value={query} onChange={e=>{setQuery(e.target.value);setForm(f=>({...f,place:e.target.value,latitude:undefined,longitude:undefined}));setActiveOption(-1);setLocationOpen(true);}} onFocus={()=>setLocationOpen(true)} onBlur={e=>{if(!e.currentTarget.parentElement?.contains(e.relatedTarget))setLocationOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setLocationOpen(false);}else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&places.length){e.preventDefault();setLocationOpen(true);setActiveOption(i=>e.key==='ArrowDown'?(i+1)%places.length:(i<=0?places.length-1:i-1));}else if(e.key==='Enter'&&locationOpen&&places[activeOption]){e.preventDefault();selectPlace(places[activeOption]);}}} placeholder="Şehir ara, örn. İstanbul…" required autoComplete="off" aria-expanded={locationOpen} aria-controls={locationOpen?fieldId('place-options'):undefined} aria-activedescendant={locationOpen&&activeOption>=0&&activeOption<places.length?fieldId(`place-${activeOption}`):undefined}/>
   {locationOpen&&<div className="location-options" id={fieldId('place-options')} role="listbox" aria-label="Doğum yeri seçenekleri">{remote?.busy&&<div className="loading" role="status"><Loader2 className="spin" size={12}/>Şehirler aranıyor…</div>}{places.map((place,i)=><button type="button" role="option" aria-selected={activeOption===i} tabIndex={-1} id={fieldId(`place-${i}`)} key={`${place.name}-${place.latitude}`} onClick={()=>selectPlace(place)}><MapPin size={12} aria-hidden="true"/>{place.name}<small>{place.region?`${place.region}, `:''}{place.country} · {place.timezone}</small></button>)}{!places.length&&!remote?.busy&&<div className="place-no-results">Şehir bulunamadı. Koordinatları elle girebilirsin.</div>}</div>}
   {remote?.error&&locationOpen&&<small role="status">{remote.error}</small>}{form.latitude!==undefined&&<small><Check size={12} aria-hidden="true"/> {form.latitude.toFixed(4)}°, {form.longitude?.toFixed(4)}° · {form.timezone}</small>}
  </div>
  <button type="button" className="button text sm" aria-expanded={manual} onClick={()=>{setManual(!manual);setLocationOpen(false);}}>{manual?'Koordinat alanlarını kapat':'Koordinat ve saat dilimini elle gir'}</button>
  {manual&&<div className="form-grid"><div className="field"><label htmlFor={fieldId('latitude')}>Enlem</label><input id={fieldId('latitude')} type="number" step="any" min={-89} max={89} value={form.latitude??''} onChange={e=>set('latitude',e.target.value===''?undefined:Number(e.target.value))} required/></div><div className="field"><label htmlFor={fieldId('longitude')}>Boylam</label><input id={fieldId('longitude')} type="number" step="any" min={-180} max={180} value={form.longitude??''} onChange={e=>set('longitude',e.target.value===''?undefined:Number(e.target.value))} required/></div><div className="field wide"><label htmlFor={fieldId('timezone')}>IANA saat dilimi</label><input id={fieldId('timezone')} value={form.timezone||''} onChange={e=>set('timezone',e.target.value)} placeholder="Europe/Istanbul" required autoComplete="off" spellCheck={false}/><small>Doğum yerinin saat dilimi; tarihî yaz saati otomatik uygulanır.</small></div><div className="field wide"><label htmlFor={fieldId('utc-offset')}>UTC farkı (isteğe bağlı, dakika)</label><input id={fieldId('utc-offset')} type="number" min={-840} max={840} value={utcOffset} onChange={e=>setUtcOffset(e.target.value)} placeholder="Saat geçişi belirsizse, örn. 180…"/></div></div>}
  {!wrappedMode&&<div className="form-grid space-top"><div className="field"><label htmlFor={fieldId('gender')}>Cinsiyet (isteğe bağlı)</label><Pick id={fieldId('gender')} label="Cinsiyet" value={form.gender||'unspecified'} onChange={v=>set('gender',v)} options={[{value:'unspecified',label:'Belirtmek istemiyorum'},{value:'female',label:'Kadın'},{value:'male',label:'Erkek'},{value:'other',label:'Diğer'}]}/></div><div className="field"><label htmlFor={fieldId('relationship')}>İlişki durumu (isteğe bağlı)</label><Pick id={fieldId('relationship')} label="İlişki durumu" value={form.relationship||'unspecified'} onChange={v=>set('relationship',v)} options={[{value:'unspecified',label:'Belirtmek istemiyorum'},{value:'single',label:'Bekâr'},{value:'no_relationship',label:'İlişkisi yok'},{value:'platonic',label:'Platonik'},{value:'relationship',label:'İlişkisi var'},{value:'married',label:'Evli'},{value:'complicated',label:'Karmaşık'}]}/></div></div>}
  <label className="check-field space-top"><Checkbox checked={consent} onCheckedChange={v=>setConsent(v===true)}/><span>Bilgilerimin {signedIn?'profilim ve haritam için kaydedilmesini':'yalnızca bu haritayı hesaplamak için kullanılmasını'} kabul ediyorum.</span></label>
  {error&&<div className="error" ref={errorRef} role="alert" tabIndex={-1}>{error}</div>}
  <button className="button primary full" disabled={busy}>{busy?<Loader2 size={16} className="spin" aria-hidden="true"/>:<span aria-hidden="true">✦</span>}{busy?'Hesaplanıyor…':wrappedMode?'Yılın özetini aç':readingMode?'Yaşam rehberimi oluştur':profileMode?'Profilimi kaydet':signedIn?'Kaydet ve haritamı hesapla':'Haritamı hesapla'}</button>
  {!signedIn&&!readingMode&&<p className="notice"><Info size={13} aria-hidden="true"/>Haritanı kayıt olmadan hesaplayabilirsin. Bilgilerini tekrar kullanmak için bir hesap oluştur.</p>}
 </form>;
}
