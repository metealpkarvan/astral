import {mod,signs,zodiac} from './astrology';
import {relationshipVoices,themeCopy,aspectText} from './synastry-copy';
import {synastryImportance} from './aspect-context';
import type {SharedChart} from './social';
export type Tone='supportive'|'challenging'|'neutral';
export type ScoreRange={min:number;max:number;scoredSamples:number;totalSamples:number};
export type SharedAspect={yours:string;theirs:string;name:string;angle:number;orb:number;tone:Tone};
export type CompatibilityTheme={key:string;label:string;planet:string;glyph:string;yours:string|null;theirs:string|null;relation:string;score:number|null;scoreRange?:ScoreRange;basis?:'aspects'|'signs'|'window'|'unavailable';signalCount?:number;scoreReason?:'unknown-placement'|'unknown-degree'|'no-aspects';tone:Tone;summary:string;text:string;detail:string;meaning:string;aspects:(SharedAspect&{interpretation:string})[]};
export type Compatibility={placements:{key:string;label:string;yours:string|null;theirs:string|null;relation:string;text:string}[];themes:CompatibilityTheme[];aspects:SharedAspect[];limited:boolean;basis?:'aspects'|'signs'|'mixed'|'window';energy:number|null;energyRange?:ScoreRange;coverage:number;scoredCoverage?:number;summary:string};
export const aspectRules=[{angle:0,name:'Kavuşum',tone:'neutral'},{angle:60,name:'Altmışlık',tone:'supportive'},{angle:90,name:'Kare',tone:'challenging'},{angle:120,name:'Üçgen',tone:'supportive'},{angle:180,name:'Karşıt',tone:'neutral'}] as const;
const pair=(a:string,b:string)=>[a,b].sort().join('|');
const links=(entries:[string,string,number][])=>Object.fromEntries(entries.map(([a,b,w])=>[pair(a,b),w]));
export const compatibilityThemes=[
 {key:'identity',label:'Kimlik ve yönelim',planet:'Güneş',glyph:'☉',weight:1,links:links([['Güneş','Güneş',1],['Güneş','Ay',.8],['Güneş','Yükselen',.6],['Güneş','Satürn',.5],['Güneş','Jüpiter',.4]])},
 {key:'emotions',label:'Duygular ve yakınlık',planet:'Ay',glyph:'☽',weight:1.3,links:links([['Ay','Ay',1],['Ay','Güneş',1],['Ay','Venüs',.8],['Ay','Satürn',.7],['Ay','Mars',.6]])},
 {key:'communication',label:'Düşünce ve iletişim',planet:'Merkür',glyph:'☿',weight:1.1,links:links([['Merkür','Merkür',1],['Merkür','Güneş',.7],['Merkür','Ay',.7],['Merkür','Satürn',.6],['Merkür','Mars',.6],['Merkür','Jüpiter',.4]])},
 {key:'attraction',label:'Sevgi ve keyif',planet:'Venüs',glyph:'♀',weight:1.1,links:links([['Venüs','Venüs',1],['Venüs','Ay',.9],['Venüs','Mars',.8],['Venüs','Güneş',.7],['Venüs','Satürn',.6],['Venüs','Yükselen',.5]])},
 {key:'action',label:'Çekim ve hareket',planet:'Mars',glyph:'♂',weight:.8,links:links([['Mars','Mars',1],['Mars','Venüs',.9],['Mars','Ay',.7],['Mars','Güneş',.6],['Mars','Yükselen',.5],['Mars','Satürn',.6]])},
 {key:'philosophy',label:'Hayata bakış',planet:'Jüpiter',glyph:'♃',weight:.35,links:links([['Jüpiter','Güneş',.8],['Jüpiter','Merkür',.8],['Jüpiter','Venüs',.6],['Jüpiter','Jüpiter',.2],['Jüpiter','Satürn',.4]])},
 {key:'responsibility',label:'Sorumluluk ve sınırlar',planet:'Satürn',glyph:'♄',weight:.65,links:links([['Satürn','Güneş',.8],['Satürn','Ay',.8],['Satürn','Venüs',.7],['Satürn','Merkür',.6],['Satürn','Mars',.6],['Satürn','Satürn',.2]])},
 {key:'approach',label:'İlk yaklaşım',planet:'Yükselen',glyph:'↑',weight:.5,links:links([['Yükselen','Yükselen',1],['Yükselen','Güneş',.8],['Yükselen','Ay',.6],['Yükselen','Venüs',.7],['Yükselen','Mars',.5]])},
];
export type ChartPoint={name:string;longitude:number};
export function chartPoints(chart:SharedChart):ChartPoint[]{
 const names=new Set(compatibilityThemes.map(t=>t.planet));
 const result=chart.positions.filter(p=>names.has(p.name)&&!(chart.unknownTime&&p.name==='Ay')).map(p=>({name:p.name,longitude:p.longitude}));
 if(!chart.unknownTime&&chart.ascendant!==null)result.push({name:'Yükselen',longitude:chart.ascendant});
 return result;
}
export function findAspect(a:number,b:number,limit:number){const distance=Math.abs(mod(a-b+180)-180);const rule=aspectRules.find(r=>Math.abs(distance-r.angle)<=limit);return rule?{...rule,orb:Math.round(Math.abs(distance-rule.angle)*100)/100}:null;}
export function aspectLimit(a:string,b:string){return [a,b].some(n=>n==='Güneş'||n==='Ay')?6:4;}
export function aspectPolarity(a:string,b:string,angle:number){
 if(angle===60)return .7;if(angle===120)return .9;if(angle===90)return -1;
 if(angle===180){
  if([pair('Güneş','Ay'),pair('Ay','Merkür')].includes(pair(a,b)))return .6;
  if(pair(a,b)===pair('Venüs','Mars'))return .15;
  if([a,b].includes('Satürn')||[pair('Ay','Mars'),pair('Merkür','Mars')].includes(pair(a,b)))return -.5;
  return 0;
 }
 // A conjunction merges themes. Its meaning depends on the actual planet pair.
 if([a,b].includes('Satürn'))return a===b?0:-.4;
 if([pair('Ay','Mars'),pair('Merkür','Mars')].includes(pair(a,b)))return -.3;
 if(a===b)return .55;
 if(pair(a,b)===pair('Güneş','Ay'))return .7;
 if([a,b].includes('Venüs'))return .5;
 if([a,b].includes('Jüpiter'))return .4;
 if([a,b].includes('Yükselen'))return .25;
 return 0;
}
export function aspectStrength(a:SharedAspect){return (1-a.orb/aspectLimit(a.yours,a.theirs))**2*synastryImportance(a.angle);}
export function energyIndex(signals:{weight:number;polarity:number}[]){
 const support=signals.reduce((s,a)=>s+a.weight*Math.max(0,a.polarity),0),pressure=signals.reduce((s,a)=>s+a.weight*Math.max(0,-a.polarity),0);
 return Math.round(50+45*(support-pressure)/(support+pressure+.55));
}
export function themeLink(key:string,a:string,b:string){return compatibilityThemes.find(t=>t.key===key)?.links[pair(a,b)]??0;}
export function energyAverage(themes:{key:string;score:number|null}[]){let total=0,norm=0;for(const t of themes){if(t.score===null)continue;const w=compatibilityThemes.find(c=>c.key===t.key)?.weight??0;total+=t.score*w;norm+=w;}return norm?Math.round(total/norm):null;}
function signRelation(a:number|null,b:number|null){if(a===null||b===null)return 'Saat gerekli';if(a===b)return 'Aynı burç';const x=signs[a].element,y=signs[b].element;if(x===y)return 'Aynı element';return [['Ateş','Hava'],['Toprak','Su']].some(p=>p.includes(x)&&p.includes(y))?'Tamamlayıcı yaklaşım':'Farklı yaklaşım';}
export function compareCharts(yours:SharedChart,theirs:SharedChart):Compatibility{
 return comparePoints(chartPoints(yours),chartPoints(theirs),yours.unknownTime||theirs.unknownTime);
}
export function comparePoints(left:ChartPoint[],right:ChartPoint[],limited=false):Compatibility{
 const aspects:SharedAspect[]=[];
 for(const a of left)for(const b of right){const aspect=findAspect(a.longitude,b.longitude,aspectLimit(a.name,b.name));if(aspect)aspects.push({yours:a.name,theirs:b.name,...aspect});}
 aspects.sort((a,b)=>a.orb-b.orb||a.yours.localeCompare(b.yours)||a.theirs.localeCompare(b.theirs));
 const themes=compatibilityThemes.map(theme=>{
  const a=left.find(p=>p.name===theme.planet),b=right.find(p=>p.name===theme.planet),sa=a?zodiac(a.longitude).sign:null,sb=b?zodiac(b.longitude).sign:null;
  const matches=aspects.filter(a=>themeLink(theme.key,a.yours,a.theirs)>0).sort((a,b)=>aspectStrength(b)*themeLink(theme.key,b.yours,b.theirs)-aspectStrength(a)*themeLink(theme.key,a.yours,a.theirs)||a.orb-b.orb);
  const active=matches.filter(a=>aspectStrength(a)>.0001),score=sa===null||sb===null||!active.length?null:energyIndex(active.map(a=>({weight:aspectStrength(a)*themeLink(theme.key,a.yours,a.theirs),polarity:aspectPolarity(a.yours,a.theirs,a.angle)})));
  const evidence:SharedAspect[]=[];
  for(const direction of [1,-1]){const e=active.find(a=>aspectPolarity(a.yours,a.theirs,a.angle)*direction>0);if(e)evidence.push(e);}
  for(const e of matches)if(!evidence.includes(e)&&evidence.length<3)evidence.push(e);
  evidence.sort((a,b)=>matches.indexOf(a)-matches.indexOf(b));
  const dominant=score!==null&&score>=58?1:score!==null&&score<=42?-1:0;
  const main=(dominant?active.find(a=>aspectPolarity(a.yours,a.theirs,a.angle)*dominant>0):null)||active[0];
  const detail=sa===null||sb===null?`${theme.label} karşılaştırması için iki kişinin de doğru doğum saati gerekli.`:`Senin ${theme.planet} ${signs[sa].name} yerleşimin ${relationshipVoices[theme.planet][sa]}, onun ${theme.planet} ${signs[sb].name} yerleşimi ise ${relationshipVoices[theme.planet][sb]} öne çıkarıyor.`;
  const summary=sa===null||sb===null?'Yerleşim bilgisi eksik olduğu için bu başlık puanlanmadı.':main?aspectText(theme.key,main.yours,main.theirs,main.angle):sa===sb?'Bu alanda benzer bir yaklaşımınız var; belirlenen açı sınırları içinde güçlü bir gezegen bağlantısı bulunmuyor.':signRelation(sa,sb)==='Aynı element'?'Bu alanda benzer bir ritim öne çıkıyor; belirlenen açı sınırları içinde güçlü bir gezegen bağlantısı bulunmuyor.':'Bu alanda farklı ihtiyaçlar öne çıkıyor. Belirlenen açı sınırları içinde güçlü bir gezegen bağlantısı bulunmuyor.';
  return {key:theme.key,label:theme.label,planet:theme.planet,glyph:theme.glyph,yours:sa===null?null:signs[sa].name,theirs:sb===null?null:signs[sb].name,relation:signRelation(sa,sb),score,signalCount:active.length,scoreReason:sa===null||sb===null?'unknown-placement' as const:!active.length?'no-aspects' as const:undefined,tone:(dominant>0?'supportive':dominant<0?'challenging':'neutral') as Tone,summary,text:summary,detail,meaning:themeCopy[theme.key].meaning,aspects:evidence.map(a=>({...a,interpretation:aspectText(theme.key,a.yours,a.theirs,a.angle)}))};
 });
 const energy=energyAverage(themes),strong=themes.filter(t=>t.score!==null).sort((a,b)=>b.score!-a.score!),weak=[...strong].reverse();
 const summary=energy===null?'Bilinen yerleşimler yorumlanabilir; belirlenen sınırlar içinde genel yüzdeyi hesaplayacak gezegen bağlantısı bulunamadı. Bu, aranızdaki uyumun düşük olduğu anlamına gelmez.':strong[0]?.score!=null&&strong[0].score>55?`${strong[0].label} aranızdaki daha akıcı alan. ${weak[0]?.score!=null&&weak[0].score<45?`${weak[0].label} ise daha fazla gerilim taşıyor.`:'Diğer başlıklarda daha dengeli veya karışık bir görünüm var.'}`:'Haritalarınızda tek bir güçlü uyum alanından çok, benzerlikler ve farklılıklar birlikte öne çıkıyor.';
 return {placements:['identity','emotions','approach'].map((key,i)=>{const t=themes.find(t=>t.key===key)!;return {key:['sun','moon','asc'][i],label:t.planet,yours:t.yours,theirs:t.theirs,relation:t.relation,text:t.summary};}),themes,aspects,limited,energy,coverage:themes.filter(t=>t.yours!==null&&t.theirs!==null).length,scoredCoverage:themes.filter(t=>t.score!==null).length,summary};
}
