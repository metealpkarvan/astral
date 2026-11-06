import type {Sky} from './astrology';
import {transitPolarity} from './aspect-context';
import type {SharedChart} from './social';
import {chartPoints,compatibilityThemes,findAspect,energyAverage,type Compatibility,type Tone,type ChartPoint} from './synastry';
export type DailyFriendFactor={transit:string;natal:string;aspect:string;angle:number;orb:number;polarity:number;weight:number};
export type DailyFriendTheme={key:string;label:string;glyph:string;baseline:number|null;score:number|null;scoreReason?:'unknown-placement'|'unknown-degree'|'no-aspects';delta:number;yours:number;theirs:number;summary:string};
export type DailyFriendCard={key:string;label:string;title:string;text:string;tone:Tone;factors:DailyFriendFactor[]};
export type FriendUpdates={date:string;sampleDate:string;energy:number|null;baseline:number|null;title:string;summary:string;themes:DailyFriendTheme[];yours:DailyFriendCard[];theirs:DailyFriendCard[]};
const transitWeights:Record<string,number>={Güneş:1,Ay:.65,Merkür:.8,Venüs:1,Mars:.85,Jüpiter:.55,Satürn:.55,Uranüs:.25,Neptün:.2,Plüton:.25};
const dailyCopy:Record<string,{support:[string,string];challenge:[string,string];neutral:[string,string]}>= {
 identity:{support:['Kendini ortaya koymak daha kolay','Kişisel yönelim ve kendini ifade etme arasında daha akıcı bir etki var. Kendi isteğinin belirginleşmesi, ilişkide daha görünür bir tavra dönüşebilir.'],challenge:['Kişisel alan daha hassas','Kişisel istekler ile beklentiler arasında baskı öne çıkıyor. Kendini ortaya koyma isteği daha keskin veya daha temkinli hissedilebilir.'],neutral:['Kendi yönün belirginleşiyor','Kimlik ve kişisel yönelim daha fazla hareketleniyor. Bu yoğunluk tek başına rahatlık veya gerilim anlamına gelmez.']},
 emotions:{support:['Duygusal yakınlık daha akıcı','Duygusal ihtiyaçları fark etme ve rahatlama tarafında destekleyici bir etki var. Yakınlık daha tanıdık ve doğal hissedilebilir.'],challenge:['Duygusal hassasiyet artabilir','Rahatlama ve güven ihtiyacı daha hassas bir alana geliyor. Küçük bir mesafe veya sertlik normalden daha güçlü hissedilebilir.'],neutral:['Duygular daha belirgin','Duygusal ihtiyaçlar daha fazla öne çıkıyor. Yakınlık isteği veya içe dönme ihtiyacı daha görünür olabilir.']},
 communication:{support:['Fikirler daha rahat birleşiyor','Düşünceleri bağlantılı ve anlaşılır bir biçimde ifade etme tarafı destekleniyor. Fikir alışverişi daha canlı ve akıcı gelebilir.'],challenge:['Düşünce akışı zorlanabilir','Düşünce ve ifade arasında daha zorlayıcı bir etki var. Bir fikrin fazla keskin, katı veya dağınık hissedilmesi kolaylaşabilir.'],neutral:['Zihin daha hareketli','Düşünme ve anlatım daha fazla hareketleniyor. Hızlanan fikirler merakı artırabilir; bu, her düşüncenin netleştiği anlamına gelmez.']},
 attraction:{support:['İlgi ve keyif daha doğal','İlgi gösterme ve hoş vakit geçirme tarafında destekleyici bir etki var. Ortak zevkler ve küçük jestler daha kolay karşılık bulabilir.'],challenge:['İlgi beklentisi hassaslaşıyor','Yakınlık ve keyif alma ihtiyacı daha hassas bir alana geliyor. Beklenen ilgiyle hissedilen karşılık arasındaki fark büyüyebilir.'],neutral:['Yakınlık ihtiyacı öne çıkıyor','İlgi, sevgi ve keyif temaları daha fazla hareketleniyor. Yakınlık isteği artabilir; bu, başka birinin duygusunu göstermez.']},
 action:{support:['Hareket temposu destekleniyor','Harekete geçme ve isteği ortaya koyma arasında daha akıcı bir etki var. Ortak bir uğraşta canlılık ve ilerleme hissi artabilir.'],challenge:['Tepkiler daha keskin olabilir','Hareket etme isteği ile engellenme hissi çakışabilir. Sabırsızlık, rekabet veya hızlı tepki daha belirgin hissedilebilir.'],neutral:['Enerji yoğunlaşıyor','İstek ve eylem daha fazla hareketleniyor. Canlılık artabilir; aynı enerji rekabet veya huzursuzluk olarak da hissedilebilir.']},
 philosophy:{support:['Yeni ihtimaller daha çekici','Yeni fikirler ve gelişim isteği destekleniyor. Farklı deneyimler daha ilgi çekici ve anlamlı gelebilir.'],challenge:['Büyük beklentiler sınanıyor','Gelişim isteği ile gerçekçilik arasında gerilim var. Bir ihtimalin çekiciliğiyle uygulanabilirliği farklı hissedilebilir.'],neutral:['Hayata bakış hareketleniyor','Anlam, öğrenme ve gelişim ihtiyacı daha belirginleşiyor. Aynı hedefe farklı bir açıdan bakma eğilimi oluşabilir.']},
 responsibility:{support:['Düzen kurmak daha kolay','Sınırlar ve sorumluluklar arasında daha akıcı bir etki var. Süreklilik ve sağlamlık hissi daha kolay oluşabilir.'],challenge:['Sorumluluklar ağır hissedilebilir','Görevler ve kişisel alan arasında baskı öne çıkıyor. Gecikme veya sınırlandırılma hissi daha güçlü yaşanabilir.'],neutral:['Sınırlar belirginleşiyor','Sorumluluk ve sınır temaları daha fazla öne çıkıyor. Neyin kalıcı, neyin yorucu olduğu daha görünür hissedilebilir.']},
 approach:{support:['İlk temas daha akıcı','Dışarıya yansıyan tavır ve kendini gösterme arasında destekleyici bir etki var. İlk karşılaşmalar daha rahat hissedilebilir.'],challenge:['Dışa yansıyan tavır hassas','Doğal yaklaşım ile dış beklentiler arasında gerilim var. Mesafe veya yoğunluk daha belirgin bir ilk izlenim yaratabilir.'],neutral:['Yaklaşımın dikkat çekiyor','Dışarıya yansıyan tavır daha fazla hareketleniyor. Bu yoğunluk, ilk izlenimin daha belirgin hissedilmesine katkı sağlayabilir.']},
};
const transitContexts:Record<string,string>={Güneş:'Güneş etkisi, kendini gösterme ve kişisel yönelim tarafını belirginleştiriyor.',Ay:'Ay etkisi, hızlı değişen duygusal tepkileri ve yakınlık ihtiyacını belirginleştiriyor.',Merkür:'Merkür etkisi, düşünceleri ve anlatım biçimini hareketlendiriyor.',Venüs:'Venüs etkisi, ilgi gösterme ve keyif alma tarafını belirginleştiriyor.',Mars:'Mars etkisi, hareket temposunu ve tepkilerin gücünü artırabilir.',Jüpiter:'Jüpiter etkisi, büyüme isteğini ve beklentilerin ölçeğini belirginleştiriyor.',Satürn:'Satürn etkisi, bu konuyu sınırlar, süreklilik ve sorumluluklarla birlikte öne çıkarıyor.',Uranüs:'Uranüs etkisi, değişim ve bağımsızlık ihtiyacını belirginleştirebilir.',Neptün:'Neptün etkisi, hayal gücü ve belirsizliği aynı konuda öne çıkarabilir.',Plüton:'Plüton etkisi, bu konudaki yoğunluk ve kontrol ihtiyacını belirginleştirebilir.'};
function impact(factors:DailyFriendFactor[]){const positive=factors.reduce((s,f)=>s+f.weight*Math.max(0,f.polarity),0),negative=factors.reduce((s,f)=>s+f.weight*Math.max(0,-f.polarity),0);return 22*(positive-negative)/(positive+negative+.7);}
function individual(points:ChartPoint[],sky:Sky){
 const sample=sky.samples[0]?.positions??sky.positions;
 return compatibilityThemes.map(theme=>{
  const natal=points.find(p=>p.name===theme.planet);
  const factors:DailyFriendFactor[]=[];
  if(natal)for(const transit of sample){const aspect=findAspect(transit.longitude,natal.longitude,3);if(!aspect)continue;
   const weight=(1-aspect.orb/3)**2*(transitWeights[transit.name]??.2)*(['Jüpiter','Satürn'].includes(natal.name)?.45:1);
   if(weight<.015)continue;
   factors.push({transit:transit.name,natal:natal.name,aspect:aspect.name,angle:aspect.angle,orb:aspect.orb,polarity:transitPolarity(transit.name,natal.name,aspect.angle),weight});
  }
  factors.sort((a,b)=>b.weight-a.weight||a.orb-b.orb);
  const value=impact(factors),tone:Tone=value>2?'supportive':value< -2?'challenging':'neutral';
  const copy=dailyCopy[theme.key][tone==='supportive'?'support':tone==='challenging'?'challenge':'neutral'];
  const evidence:DailyFriendFactor[]=[];
  for(const sign of [1,-1]){const f=factors.find(f=>f.polarity*sign>0);if(f)evidence.push(f);}
  for(const f of factors)if(evidence.length<2&&!evidence.includes(f))evidence.push(f);
  evidence.sort((a,b)=>b.weight-a.weight);
  return {key:theme.key,label:theme.label,impact:value,total:factors.reduce((s,f)=>s+f.weight,0),title:copy[0],text:`${copy[1]} ${factors[0]?transitContexts[factors[0].transit]||'':''}`.trim(),tone,factors:evidence};
 });
}
export function friendUpdates(yours:SharedChart,theirs:SharedChart,compatibility:Compatibility,sky:Sky):FriendUpdates{
 return friendUpdatesFromPoints(chartPoints(yours),chartPoints(theirs),compatibility,sky);
}
export function friendUpdatesFromPoints(yours:ChartPoint[],theirs:ChartPoint[],compatibility:Compatibility,sky:Sky):FriendUpdates{
 const left=individual(yours,sky),right=individual(theirs,sky);
 const themes=compatibility.themes.map(theme=>{
  const a=left.find(t=>t.key===theme.key)!,b=right.find(t=>t.key===theme.key)!;
  const delta=theme.score===null?0:Math.round((a.impact+b.impact)/2),score=theme.score===null?null:Math.max(5,Math.min(95,theme.score+delta));
  const summary=a.impact>2&&b.impact< -2?'Senin tarafında daha akıcı, onun tarafında daha zorlayıcı etkiler var. Aynı konu bugün farklı hissedilebilir.':b.impact>2&&a.impact< -2?'Onun tarafında daha akıcı, senin tarafında daha zorlayıcı etkiler var. Aynı konu bugün farklı hissedilebilir.':delta>2?'İkinizin günlük etkileri bu alandaki temel uyumu destekliyor.':delta< -2?'Günlük etkiler bu alanda temel uyuma göre daha fazla gerilim taşıyor.':'Günlük etkiler bu alandaki temel uyumu belirgin biçimde değiştirmiyor.';
  return {key:theme.key,label:theme.label,glyph:theme.glyph,baseline:theme.score,score,scoreReason:theme.scoreReason,delta,yours:Math.round(a.impact),theirs:Math.round(b.impact),summary};
 });
 const ranked=themes.filter(t=>t.score!==null).sort((a,b)=>Math.abs(b.yours)+Math.abs(b.theirs)-Math.abs(a.yours)-Math.abs(a.theirs));
 const current=ranked[0],active=current&&(Math.abs(current.yours)+Math.abs(current.theirs)>3);
 const cards=(items:ReturnType<typeof individual>)=>items.filter(t=>t.factors.length).sort((a,b)=>b.total-a.total).slice(0,4).map(({key,label,title,text,tone,factors})=>({key,label,title,text,tone,factors}));
 const natalSummary=current?compatibility.themes.find(t=>t.key===current.key)?.summary.split(/(?<=\.)\s+/)[0]||'':'';
 return {date:sky.samples[0]?.date??sky.start.slice(0,10),sampleDate:sky.sampleDate,energy:energyAverage(themes),baseline:compatibility.energy,
  title:compatibility.energy===null?'Bugünün etkilerini ayrı incele.':active?`${current.label} bugün öne çıkıyor.`:'Temel ritminiz bugün korunuyor.',summary:compatibility.energy===null?'Genel uyum için yüzde üretilmedi; bu nedenle günlük bir uyum yüzdesi de gösterilmiyor. İkinizin kişisel transit yorumlarını aşağıda inceleyebilirsin.':active?`${natalSummary} ${current.summary}`:'Seçilen transit sınırları içinde ortak ritminizi belirgin biçimde değiştiren bir günlük etki yok. Doğum haritalarınızın temel karşılaştırması öne çıkıyor.',themes,yours:cards(left),theirs:cards(right)};
}
