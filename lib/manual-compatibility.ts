import {DateTime} from 'luxon';
import {z} from 'zod';
import {calculateChart,positionsAt,signs,zodiac,planets,type Profile,type Sky} from './astrology';
import {chartPoints,comparePoints,energyAverage,type Compatibility,type CompatibilityTheme,type ChartPoint} from './synastry';
import {relationshipVoices,themeCopy} from './synastry-copy';
import {friendUpdatesFromPoints,type FriendUpdates} from './friend-updates';
import {dailyWindow,type DailyWindow,type WindowSample} from './manual-daily-window';
import {compareBirthWindow} from './manual-birth-window';
import type {SharedChart} from './social';
export const manualPlanetNames=['Güneş','Ay','Yükselen','Merkür','Venüs','Mars','Jüpiter','Satürn'] as const;
export type ManualPlanet=typeof manualPlanetNames[number];
const signValues=z.object(Object.fromEntries(manualPlanetNames.map(n=>[n,z.number().int().min(0).max(11).optional()])) as Record<ManualPlanet,z.ZodOptional<z.ZodNumber>>).strict();
const degreeValues=z.object(Object.fromEntries(manualPlanetNames.map(n=>[n,z.number().min(0).lt(30).optional()])) as Record<ManualPlanet,z.ZodOptional<z.ZodNumber>>).strict();
export const manualPersonSchema=z.object({
 name:z.string().trim().max(60).optional(),birthDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),birthTime:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
 location:z.object({name:z.string().trim().min(1).max(150),latitude:z.number().min(-89).max(89),longitude:z.number().min(-180).max(180),timezone:z.string().min(1).max(80)}).strict().optional(),
 dayPart:z.number().int().min(0).max(3).optional(),signs:signValues.optional(),degrees:degreeValues.optional(),utcOffset:z.number().min(-840).max(840).optional(),
}).strict();
export type ManualPersonInput=z.infer<typeof manualPersonSchema>;
export type ManualPlacement={name:string;glyph:string;sign:number;longitude:number|null;house?:number|null;source:'calculated'|'date-range'|'entered'};
export type ManualPerson={name:string;placements:ManualPlacement[];exactChart:SharedChart|null;notes:string[]};
export type ManualAnalysis={windowConflict:boolean;samples:WindowSample[];dailyRange:DailyWindow|null;person:ManualPerson;comparison:Compatibility;updates:FriendUpdates|null;dailyCoverage:number};
const shared=(c:SharedChart):SharedChart=>({positions:c.positions,ascendant:c.ascendant,midheaven:c.midheaven,houses:c.houses,aspects:c.aspects,elements:c.elements,unknownTime:c.unknownTime,warning:c.warning});
function interval(input:ManualPersonInput,now:Date){
 const date=input.birthDate!;const day=DateTime.fromISO(date,{zone:input.location?.timezone||'UTC'});
 if(!day.isValid||day.toISODate()!==date||day.year<1900||date>DateTime.fromJSDate(now,{zone:'Europe/Istanbul'}).toISODate()!)throw new Error('Doğum tarihini kontrol et; 1900 ile bugün arasında geçerli bir tarih olmalı.');
 // Without a location, cover all supported civil time zones, rather than invent UTC noon.
 const clock=input.birthTime?day.set({hour:Number(input.birthTime.slice(0,2)),minute:Number(input.birthTime.slice(3))}):null;
 const start=input.location?day.startOf('day'):(clock||day.startOf('day')).minus({hours:14});
 const end=input.location?day.plus({days:1}).startOf('day'):(clock||day.plus({days:1}).startOf('day')).plus({hours:12});
 const instants:Date[]=[];for(let t=start;t<end;t=t.plus({hours:1}))instants.push(t.toJSDate());instants.push(new Date(end.toMillis()-1));
 return instants.map(positionsAt);
}
export function buildManualPerson(raw:ManualPersonInput,now=new Date()):ManualPerson{
 const input=manualPersonSchema.parse(raw),placements:ManualPlacement[]=[],notes:string[]=[];
 let exactChart:SharedChart|null=null;
 if(input.birthDate&&input.birthTime&&input.location){
  const profile:Profile={firstName:'Manuel',lastName:'Kişi',birthDate:input.birthDate,birthTime:input.birthTime,place:input.location.name,latitude:input.location.latitude,longitude:input.location.longitude,timezone:input.location.timezone,gender:'unspecified',relationship:'unspecified',consent:true,...(input.utcOffset===undefined?{}:{utcOffset:input.utcOffset})};
  const c=calculateChart(profile);exactChart=shared(c);
  for(const p of c.positions)placements.push({name:p.name,glyph:p.glyph,sign:p.sign,longitude:p.longitude,source:'calculated'});
  if(c.ascendant!==null)placements.push({name:'Yükselen',glyph:'↑',sign:zodiac(c.ascendant).sign,longitude:c.ascendant,source:'calculated'});
 }else if(input.birthDate){
  const samples=interval(input,now);
  for(const p of samples[0]){
   const values=samples.map(s=>s.find(v=>v.name===p.name)!);
   // Keep only signs stable across the whole possible interval; a small guard excludes cusp grazing.
   if(values.every(v=>v.sign===p.sign&&v.degree>.02&&v.degree<29.98))placements.push({name:p.name,glyph:p.glyph,sign:p.sign,longitude:null,source:'date-range'});
  }
  notes.push(input.location?'Doğum saati bilinmiyor: gün boyunca değişmeyen gezegen burçları kullanıldı. Dereceler ve yükselen tahmin edilmedi.':'Doğum yeri veya saati eksik: olası saat dilimlerini kapsayan aralıkta değişmeyen burçlar kullanıldı. Dereceler tahmin edilmedi.');
 }
 for(const name of manualPlanetNames){
  const sign=input.signs?.[name],degree=input.degrees?.[name],old=placements.find(p=>p.name===name);
  if(sign===undefined){if(degree!==undefined)notes.push(`${name} derecesi için burcunu da seçmelisin; bu derece kullanılmadı.`);continue;}
  if(old&&old.sign!==sign){notes.push(`${name}, doğum bilgisine göre ${signs[old.sign].name}; elle ${signs[sign].name} seçtin. Analizde elle seçtiğin burç kullanıldı.`);exactChart=null;}
  const longitude=degree!==undefined?sign*30+degree:old?.sign===sign?old.longitude:null;
  if(degree!==undefined&&old?.longitude!==longitude)exactChart=null;
  const p:ManualPlacement={name,glyph:name==='Yükselen'?'↑':planets.find(p=>p.name===name)?.glyph||'',sign,longitude,source:'entered'};
  if(old)placements[placements.indexOf(old)]=p;else placements.push(p);
 }
 if(!placements.some(p=>manualPlanetNames.includes(p.name as ManualPlanet)))throw new Error('En az bir bilinen burç seç veya doğum tarihini gir. Diğer alanları boş bırakabilirsin.');
 if(input.birthTime&&!input.birthDate)notes.push('Doğum tarihi olmadan saat bilgisi gezegen hesaplamasında kullanılamadı. Elle girdiğin burçlar değerlendirildi.');
 if(input.birthTime&&input.birthDate&&!input.location)notes.push('Saatin doğru saat dilimine çevrilebilmesi için doğum yerini listeden seçebilirsin. Şimdilik tarih aralığındaki burçlar kullanıldı.');
 if(!placements.some(p=>p.name==='Ay'))notes.push('Ay burcu kesinleşmedi. Biliyorsan elle seçerek duygusal karşılaştırmaya katabilirsin.');
 if(!placements.some(p=>p.name==='Yükselen'))notes.push('Yükselen bilinmiyor. Biliyorsan doğum saati olmadan da elle seçebilirsin.');
 const asc=placements.find(p=>p.name==='Yükselen');
 for(const p of placements)p.house=asc?(p.sign-asc.sign+12)%12+1:null;
 if(asc&&!exactChart)notes.push('Ev yerleşimleri bilinen yükselen burcuna göre Whole Sign yöntemiyle çıkarıldı; burç içindeki dereceler tahmin edilmedi.');
 const order=['Güneş','Ay','Yükselen',...planets.map(p=>p.name).filter(n=>!['Güneş','Ay'].includes(n))];
 placements.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));
 return {name:input.name||'Manuel kişi',placements,exactChart,notes};
}
function signTheme(theme:CompatibilityTheme,yours:number|undefined,theirs:ManualPlacement|undefined):CompatibilityTheme{
 if(yours===undefined||!theirs){const summary='Bu başlık için yeterli yerleşim bilgisi yok. Bildiğin burcu eklediğinde yorum hazırlanır.';return {...theme,basis:'unavailable',signalCount:0,scoreReason:'unknown-placement',score:null,yours:yours===undefined?null:signs[yours].name,theirs:theirs?signs[theirs.sign].name:null,relation:'Bilgi eksik',summary,text:summary,detail:'Bilinmeyen yerleşimler puana katılmaz.',aspects:[]};}
 const a=signs[yours],b=signs[theirs.sign],gap=Math.min((yours-theirs.sign+12)%12,(theirs.sign-yours+12)%12);
 const relation=yours===theirs.sign?'Aynı burç':a.element===b.element?'Aynı element':[['Ateş','Hava'],['Toprak','Su']].some(p=>p.includes(a.element)&&p.includes(b.element))?'Tamamlayıcı yaklaşım':'Farklı yaklaşım';
 const tone=gap===0||gap===2||gap===4?'supportive':gap===3?'challenging':'neutral',copy=themeCopy[theme.key];
 const summary=gap===0?`Aynı ${theme.planet} burcunu paylaşıyorsunuz. Bu alanda benzer ihtiyaçlar ve alışkanlıklar öne çıkabilir.`:gap===6?copy.opposition:tone==='supportive'?copy.support:tone==='challenging'?copy.challenge:'Bu alanda farklı ritimler öne çıkıyor. Benzerlikleriniz kadar ihtiyaç farkınız da bağın nasıl hissedildiğini etkileyebilir.';
 return {...theme,basis:'signs',signalCount:0,scoreReason:'unknown-degree',yours:a.name,theirs:b.name,relation,score:null,tone,summary,text:summary,detail:`Senin ${theme.planet} ${a.name} yerleşimin ${relationshipVoices[theme.planet][yours]}, onun ${theme.planet} ${b.name} yerleşimi ise ${relationshipVoices[theme.planet][theirs.sign]} öne çıkarıyor.`,aspects:[]};
}
export function manualAnalysis(yours:SharedChart,raw:ManualPersonInput,sky?:Sky,now=new Date()):ManualAnalysis{
 const person=buildManualPerson(raw,now),own=chartPoints(yours),known:ChartPoint[]=person.placements.filter(p=>p.longitude!==null&&manualPlanetNames.includes(p.name as ManualPlanet)).map(p=>({name:p.name,longitude:p.longitude!}));
 const base=comparePoints(own,known,true);
 const themes=base.themes.map(t=>{const a=own.find(p=>p.name===t.planet),b=person.placements.find(p=>p.name===t.planet);return a&&b&&b.longitude!==null?{...t,basis:'aspects' as const}:signTheme(t,a?zodiac(a.longitude).sign:undefined,b);});
 const count=themes.filter(t=>t.yours!==null&&t.theirs!==null).length,exact=themes.filter(t=>t.basis==='aspects').length;
 if(!count)throw new Error('İki tarafta da bilinen ortak bir yerleşim bulunamadı. Örneğin Güneş burcunu ekleyerek başlayabilirsin.');
 const basis=count===exact?'aspects':exact?'mixed':'signs';
 let comparison:Compatibility={...base,themes,basis,limited:count<8||basis!=='aspects',coverage:count,scoredCoverage:themes.filter(t=>t.score!==null).length,energy:energyAverage(themes),summary:basis==='aspects'?base.summary:`Karşılaştırma ${count} bilinen başlığa dayanıyor. ${exact?`${exact} başlık dereceye göre, diğerleri burçlara göre yorumlandı.`:'Gezegen dereceleri bilinmediği için yorumlar burçlara dayanır; genel bir yüzde üretilmez.'}`,
  placements:['identity','emotions','approach'].map((key,i)=>{const t=themes.find(t=>t.key===key)!;return {key:['sun','moon','asc'][i],label:t.planet,yours:t.yours,theirs:t.theirs,relation:t.relation,text:t.summary};})};
 const window=compareBirthWindow(yours,raw,comparison,now);if(window){person.notes.push(window.note);if(window.comparison)comparison=window.comparison;}
 const samples=window?.samples??[];
 return {person,comparison,windowConflict:window?.comparison===null,samples,dailyRange:dailyWindow(yours,comparison,samples,sky),...manualDailyUpdates(yours,person,comparison,sky)};
}
export function manualDailyUpdates(yours:SharedChart,person:ManualPerson,comparison:Compatibility,sky?:Sky):{updates:FriendUpdates|null;dailyCoverage:number}{
 const own=chartPoints(yours),known=person.placements.filter(p=>p.longitude!==null&&manualPlanetNames.includes(p.name as ManualPlanet)).map(p=>({name:p.name,longitude:p.longitude!}));
 const dailyThemes=comparison.themes.map(t=>t.basis==='aspects'?t:{...t,score:null});
 const exact=dailyThemes.filter(t=>t.basis==='aspects').length;
 const dailyComparison={...comparison,themes:dailyThemes,energy:energyAverage(dailyThemes)};
 const updates=sky&&exact?friendUpdatesFromPoints(own,known,dailyComparison,sky):null;
 return {updates,dailyCoverage:exact};
}
