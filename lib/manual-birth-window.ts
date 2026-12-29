import {DateTime} from 'luxon';
import {positionsAt,anglesAt,zodiac,mod} from './astrology';
import {chartPoints,compareCharts,energyAverage,type Compatibility} from './synastry';
import type {SharedChart} from './social';
import type {ManualPersonInput} from './manual-compatibility';
import {themeCopy} from './synastry-copy';
import {scoreRange as range,type WindowSample} from './manual-daily-window';
export type BirthWindowResult={samples:WindowSample[];comparison:Compatibility|null;note:string};
// These are sampled possible birth moments, not an inferred or stored birth time.
export function compareBirthWindow(yours:SharedChart,input:ManualPersonInput,template:Compatibility,now=new Date()):BirthWindowResult|null{
 if(!input.birthDate||!input.location||input.birthTime||Object.values(input.degrees||{}).some(v=>v!==undefined))return null;
 const start=DateTime.fromISO(input.birthDate,{zone:input.location.timezone}).startOf('day');
 const end=Math.min(start.plus({days:1}).startOf('day').toMillis(),now.getTime());
 const samples:WindowSample[]=[];
 for(let time=start.toMillis();time<end;time+=5*60_000){
  const local=DateTime.fromMillis(time,{zone:input.location.timezone});
  if(input.dayPart!==undefined&&Math.floor(local.hour/6)!==input.dayPart)continue;
  const date=new Date(time),positions=positionsAt(date),angles=anglesAt(date,input.location.latitude,input.location.longitude);
  if(!Object.entries(input.signs||{}).every(([name,sign])=>(name==='Yükselen'?zodiac(angles.ascendant).sign:positions.find(p=>p.name===name)?.sign)===sign))continue;
  const base=Math.floor(angles.ascendant/30)*30;
  positions.forEach(p=>p.house=Math.floor(mod(p.longitude-base)/30)+1);
  const candidate:SharedChart={positions,...angles,houses:Array.from({length:12},(_,i)=>mod(base+i*30)),aspects:[],elements:{},unknownTime:false,warning:null};
  const result=compareCharts(yours,candidate);
  // Do not display guessed sign placements that were not available in the input.
  const themes=result.themes.map(t=>template.themes.find(v=>v.key===t.key)?.basis==='unavailable'?{...t,score:null}:t);
  samples.push({minute:local.hour*60+local.minute,points:chartPoints(candidate),scores:themes.map(t=>t.score),energy:energyAverage(themes)});
 }
 if(!samples.length)return {samples,comparison:null,note:'Girilen burçları, tarihi, yeri ve saat aralığını aynı anda karşılayan bir saat örneği bulunamadı. Elle seçtiğin burçların yorumları korunuyor. Bu bilgilerle bir yüzde aralığı üretilmedi.'};
 const themes=template.themes.map((t,i)=>{
  if(t.basis==='unavailable')return t;
  const scoreRange=range(samples.map(s=>s.scores[i]));
  const allScored=scoreRange?.scoredSamples===samples.length;
  const tone=scoreRange&&allScored?(scoreRange.min>=58?'supportive':scoreRange.max<=42?'challenging':'neutral'):'neutral';
  const copy=themeCopy[t.key];
  const summary=!scoreRange?'Olası anlarda bu başlığı sayısal olarak değerlendirecek bağlantı bulunamadı. Bilinen burçların yaklaşımını aşağıda okuyabilirsin.':tone==='supportive'?copy.support:tone==='challenging'?copy.challenge:t.detail;
  return {...t,basis:'window' as const,score:null,scoreRange:scoreRange||undefined,scoreReason:scoreRange?undefined:'no-aspects' as const,tone:tone as typeof t.tone,signalCount:undefined,aspects:[],summary,text:summary};
 });
 const energyRange=range(samples.map(s=>s.energy));
 return {samples,comparison:{...template,themes,basis:'window',energy:null,energyRange:energyRange||undefined,scoredCoverage:themes.filter(t=>t.scoreRange).length,
  summary:energyRange?'Verdiğin bilgilere uyan farklı doğum saatlerini karşılaştırdık. Aralık, bu saatlerde çıkan en düşük ve en yüksek uyum puanlarını gösteriyor.':'Verdiğin bilgilerle genel bir uyum puanı hesaplanamadı.'},
  note:`Doğum günü 5 dakikalık adımlarla tarandı. Bilgilerine uyan ${samples.length} örnek karşılaştırıldı. Puanlar semboliktir. Doğum saatini veya ilişkinin geleceğini göstermez.`};
}
