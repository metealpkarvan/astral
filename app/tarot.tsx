'use client';
import {useEffect,useRef,useState} from 'react';
import {Sparkles,ArrowUpRight,Check,Loader2,LockKeyhole} from 'lucide-react';
import {api,Pick} from './forms';
import {tarotDeck,type Draw} from '@/lib/tarot';
import {startSkyRefresh} from '@/lib/sky-refresh';
import {readableTarot,type TarotInterpretation,type TarotState,type TarotTopic,type TarotCount} from '@/lib/tarot-reading';
import { openAssistant, tarotTopic } from '@/lib/assistant-bridge';

export function Tarot({signedIn,onAuth}:{signedIn:boolean;onAuth:()=>void}){
 const [state,setState]=useState<TarotState|null>(null),[loading,setLoading]=useState(signedIn),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [count,setCount]=useState('3'),[topic,setTopic]=useState<TarotTopic>('general'),[intention,setIntention]=useState(''),[picks,setPicks]=useState<{sessionId:string;slots:number[]}>({sessionId:'',slots:[]});
 const pending=useRef(false),revision=useRef(0);
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!signedIn)return;
  let readVersion=revision.current;
  return startSkyRefresh<{value:TarotState;version:number}>({
   async load(signal){readVersion=revision.current;const response=await fetch('/api/tarot',{signal,cache:'no-store',credentials:'same-origin'});if(!response.ok)throw new Error('Açılımın güncellenemedi. Bağlantını kontrol edip yeniden dene.');return {value:await response.json(),version:readVersion};},
   onStart(){},onData({value,version}){if(version===revision.current&&!pending.current){setState(value);setError('');}},onError(){if(readVersion===revision.current&&!pending.current)setError('Açılımın güncellenemedi. Bağlantını kontrol edip yeniden dene.');},onFinish(){setLoading(false);},visible:()=>document.visibilityState==='visible',
   subscribe(wake){document.addEventListener('visibilitychange',wake);for(const event of ['focus','pageshow','online'])window.addEventListener(event,wake);return()=>{document.removeEventListener('visibilitychange',wake);for(const event of ['focus','pageshow','online'])window.removeEventListener(event,wake);};},
  });
 },[signedIn,attempt]);
 async function request(path:string,data:unknown){
  if(pending.current)return;pending.current=true;revision.current++;setBusy(true);setError('');
  try{const value=await api<TarotState>(path,'POST',data);revision.current++;setState(value);}catch(e){setError(e instanceof Error?e.message:'İşlem tamamlanamadı. Aynı seçimi yeniden deneyebilirsin.');}
  finally{revision.current++;pending.current=false;setBusy(false);}
 }
 const selected=state?.spreads[Number(count) as TarotCount];
 const active=selected?.status==='selecting',complete=selected?.status==='complete',session=selected?.session;
 const chosen=picks.sessionId===session?.id?picks.slots:[];
 const needed=session?.count??Number(count),positions=needed===1?['Günün mesajı']:['Geçmiş','Şimdi','Olasılıklar'];
 const reading=selected?.reading;
 function select(slot:number){if(busy||!active||!session)return;setPicks(previous=>{const old=previous.sessionId===session.id?previous.slots:[];return {sessionId:session.id,slots:old.includes(slot)?old.filter(x=>x!==slot):old.length<needed?[...old,slot]:old};});}
 return <div className="tarot-screen">
  {signedIn&&<div className="tarot-daily-status"><span className="mono-label">{loading?'GÜNLÜK HAKLARIN YÜKLENİYOR':'KALAN GÜNLÜK HAK'}</span><span>{state?.totalRemaining??'—'} / 2 hak</span></div>}
  <p className="tarot-ritual">{signedIn?'Aklındaki konuyu düşün ve kapalı kartlardan seçim yap. Seçimini tamamladığında kartların birlikte açılacak.':'Tek kartla gününe bir tema seç veya üç kartla geçmişi, bugünü ve bir sonraki adımı düşün.'}</p>
  <p className="tiny-note">Her gün tek kart için 1, üç kart için 1 açılım hakkı var. Haklar Türkiye saatiyle gece yarısı yenilenir.</p>
  {signedIn&&<div className="tarot-spread-switch" role="group" aria-label="Yorum türü">{([1,3] as const).map(value=><button type="button" key={value} aria-pressed={Number(count)===value} disabled={busy||loading} onClick={()=>{if(Number(count)===value)return;setCount(String(value));setPicks({sessionId:'',slots:[]});setError('')}}><span>{value===1?'Tek kart · Günlük':'Üç kart'}</span><small>{state?.spreads[value].remaining??'—'} / 1 hak</small></button>)}</div>}
  {error&&<div role="alert" className="error"><p>{error}</p>{signedIn&&<button type="button" className="editorial-link" disabled={busy||loading} onClick={()=>setAttempt(value=>value+1)}>Açılımı yeniden yükle ↗</button>}</div>}
  {!signedIn?<div className="tarot-guest-entry">
   <p>Konunu seçmek ve açılımını hesabında saklamak için giriş yap.</p>
   <button type="button" className="deep-button" onClick={onAuth}><LockKeyhole size={17} aria-hidden="true"/> GİRİŞ YAP VE KART SEÇ</button>
  </div>:loading?<p role="status"><Loader2 className="spin" size={18}/> Açılımın yükleniyor…</p>:complete?<>
   {reading?<><div className="tarot-complete-heading"><span className="mono-label"><Check size={14}/> BUGÜNÜN KARTLARI SAKLANDI</span><p>Seçtiğin konu: {reading.intention||'Genel yorum'}</p></div><ReadingCards draws={reading.draws} topic={reading.topic} interpretation={reading.interpretation} intention={reading.intention}/></>:<p>Bu açılım türünün bugünkü hakkını kullandın. Kaydedilmiş bir yorumun bulunmuyor.</p>}
   <p className="tarot-next">Bu açılım türü için yeni hak: {state&&new Date(state.availableAt).toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'})}. Bugünkü yorumunu istediğin kadar tekrar okuyabilirsin.</p>
  </>:active&&session?<>
   <div className="tarot-sealed-note"><span className="mono-label">78 KART · KAPALI DESTE</span><p>{session.topic==='love'?'İlişkiler':session.topic==='career'?'İş & hedefler':'Genel'} · {session.count===1?'Tek kart':'Üç kart'}{session.intention&&` · ${session.intention}`}</p><p>Desten karıştırıldı. Seçim sıran kartın açılımdaki yerini belirler. {needed-chosen.length?`${needed-chosen.length} kart daha seç.`:'Kartların hazır; birlikte açabilirsin.'}</p></div>
   <div className={`spread-slots ${needed===1?'single-spread':''}`} aria-live="polite">{positions.map((position,i)=><div key={position} className={`spread-slot ${chosen[i]!==undefined?'chosen':''}`}><span className="number">{position.toLocaleUpperCase('tr')}</span><Sparkles strokeWidth={.6}/><small>{chosen[i]===undefined?`${i+1}. kartını seç`:`${chosen[i]+1}. kapalı kart seçildi`}</small></div>)}</div>
   <div className="tarot-selection-actions"><div className="tarot-card-counter mono-label" aria-live="polite">{chosen.length} / {needed} KART SEÇİLDİ</div><button className="deep-button tarot-reveal" disabled={busy||chosen.length!==needed} onClick={()=>request('tarot/reveal',{sessionId:session.id,slots:chosen})}>{busy?<Loader2 className="spin" size={17}/>:<ArrowUpRight size={17}/>} KARTLARIMI AÇ</button></div>
   <div className="deck tarot-sealed-deck">{Array.from({length:78},(_,slot)=><button type="button" key={slot} className={`deck-card ${chosen.includes(slot)?'tarot-picked':''}`} aria-label={`${slot+1}. kapalı tarot kartı`} aria-pressed={chosen.includes(slot)} disabled={busy||(!chosen.includes(slot)&&chosen.length===needed)} onClick={()=>select(slot)}><Sparkles strokeWidth={.8}/>{chosen.includes(slot)&&<span className="tarot-pick-order">{chosen.indexOf(slot)+1}</span>}</button>)}</div>
   <p className="tiny-note">Açmadan önce seçtiğin karta tekrar dokunarak seçimini değiştirebilirsin. Kartları açtığında yalnızca bu açılım türünün günlük hakkı kullanılır.</p>
  </>:<>
   <div className="tarot-config"><div className="field"><label>Yorum konusu</label><Pick label="Tarot konusu" value={topic} onChange={v=>setTopic(v as TarotTopic)} options={[{value:'general',label:'Genel'},{value:'love',label:'İlişkiler'},{value:'career',label:'İş & hedefler'}]}/></div></div>
   <div className="field"><label htmlFor="tarot-intention">Merak ettiğin konu (isteğe bağlı)</label><textarea id="tarot-intention" name="tarot-intention" autoComplete="off" value={intention} onChange={e=>setIntention(e.target.value)} maxLength={300} placeholder="Bugün hangi konuda kendime daha yakından bakmak istiyorum?"/><button type="button" className="orbit-discuss" onClick={()=>openAssistant({question:intention.trim()||'Aklımdaki bir konuyu seninle konuşmak istiyorum.'})}>Bu konuyu asistanla konuş ↗</button></div>
   <p className="tarot-spread-explainer">{count==='3'?'İlk kart geçmişi, ikinci kart bugünkü durumunu, üçüncü kart ise olası bir sonraki adımı yorumlar.':'Tek kart, bugün üzerinde düşünmek istediğin konu için kısa bir yorum sunar.'} Düz ve ters yerleşimler birlikte değerlendirilir.</p>
   <button type="button" className="deep-button" disabled={busy||!state} onClick={()=>request('tarot/start',{count:Number(count),topic,intention})}>{busy?<Loader2 className="spin" size={17} aria-hidden="true"/>:<Sparkles size={17} aria-hidden="true"/>} DESTEMİ KARIŞTIR VE BAŞLA</button>
  </>}
  <details className="tarot-method"><summary>Yorum nasıl hazırlanıyor?</summary><p>Yorumda Rider–Waite–Smith destesindeki 78 kartın geleneksel anlamları kullanılır. Seçtiğin konu, kartların sırası ve düz ya da ters gelmesi dikkate alınır. Üç kart seçtiğinde kartların birbiriyle ilişkisi de yorumlanır.</p><p>Tek kart ve üç kart açılımlarının her biri günde bir kez yapılabilir. Birinin hakkını kullanmak diğerini etkilemez; aynı türde tekrar açılım yapmak yerine kaydedilen yorumunu yeniden okuyabilirsin.</p><a href="https://www.gutenberg.org/files/43548/43548-h/43548-h.htm" target="_blank" rel="noreferrer">Tarihî tarot sembolizmi kaynağı ↗</a></details>
 </div>;
}

export function ReadingCards({draws,topic,interpretation,intention,onBeforeAsk}:{draws:Draw[];topic:string;interpretation?:TarotInterpretation;intention?:string;onBeforeAsk?:()=>void}){
 const reading=readableTarot(draws,(topic==='love'||topic==='career'?topic:'general'),interpretation);
 return <div className="tarot-interpretation"><div className="editorial-title"><span className="mono-label">AÇILIMININ HİKÂYESİ</span><h2>{reading.title}</h2><p>{reading.summary}</p></div>
  <div className={`reading-grid ${draws.length===1?'single-reading':''}`}>{reading.cards.map((card,i)=><section className="panel reading-card" key={card.position}><div className="eyebrow">{card.position.toLocaleUpperCase('tr')} · {card.reversed?'TERS':'DÜZ'}</div><span className="card-symbol" aria-hidden="true" style={{transform:card.reversed?'rotate(180deg)':undefined}}>{tarotDeck[draws[i].id].symbol}</span><h3>{card.name}</h3><span className="tag">{tarotDeck[draws[i].id].keyword}</span><p className="space-top">{card.meaning}</p>{card.context&&<p>{card.context}</p>}</section>)}</div>
  {reading.connections.length>0&&<section className="tarot-connections"><h3>Kartların birlikte yorumu</h3>{reading.connections.map(text=><p key={text}>{text}</p>)}</section>}<p className="tarot-action">{reading.action}</p>
  <button type="button" className="orbit-discuss" onClick={()=>{const built=tarotTopic(draws,topic,reading,intention);const question=intention?.trim()?intention.trim():'Bu tarot açılımını benimle birlikte yorumlar mısın?';if(onBeforeAsk){onBeforeAsk();requestAnimationFrame(()=>openAssistant({question,topic:built}));}else openAssistant({question,topic:built});}}>Bu açılımı asistanla tartış ↗</button>
 </div>;
}
