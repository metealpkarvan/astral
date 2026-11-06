import { mod, signs, type Chart, type Position, type Sky } from './astrology';
import {scoreMoods,type MoodSignal} from './mood-score';
import {transitPolarity} from './aspect-context';
import {dailyPersonalSummary,type GuideEvidence} from './daily-personal-summary';
export {moodThemes,type MoodScore} from './mood-score';

// Editorial astrology rules, not a statistical model or predictions of outcomes.
// Vectors: self-expression, connection, communication, resources, direction, rest.
type Vector = [number, number, number, number, number, number];
const signWeights: Vector[] = [
 [3,0,1,0,2,0], [0,1,0,3,1,1], [1,1,3,0,1,0], [0,3,0,1,0,2],
 [3,2,1,0,0,0], [0,0,2,2,2,0], [1,3,2,0,0,0], [1,2,0,2,0,1],
 [2,0,2,0,2,0], [0,0,0,2,3,1], [1,1,2,0,2,0], [1,2,0,0,0,3],
];
const planetWeights: Record<string, Vector> = {
 Güneş:[3,0,0,0,2,0], Ay:[0,2,0,0,0,3], Merkür:[0,0,4,1,0,0],
 Venüs:[1,3,0,2,0,0], Mars:[3,0,0,0,2,0], Jüpiter:[1,0,2,1,3,0],
 Satürn:[0,0,0,2,3,1], Uranüs:[2,0,2,0,1,0], Neptün:[1,1,0,0,0,3],
 Plüton:[1,1,0,2,0,2], Yükselen:[3,1,0,0,0,1], MC:[0,0,0,1,4,0],
};
const transitWeights:Record<string,number>={Güneş:1,Ay:.8,Merkür:.7,Venüs:1,Mars:.9,Jüpiter:.8,Satürn:.8,Uranüs:.45,Neptün:.4,Plüton:.45};
function targetWeight(name:string){return ['Güneş','Ay','Yükselen','MC'].includes(name)?1.3:['Merkür','Venüs','Mars'].includes(name)?1:['Jüpiter','Satürn'].includes(name)?.5:.15;}
function pairVector(a:string,b:string){return planetWeights[a].map((v,i)=>.65*v+.35*planetWeights[b][i]);}
const houseFocus = [0,3,2,5,0,5,1,3,2,4,1,5];
const aspectRules = [
 {angle:0,name:'Kavuşum',polarity:0}, {angle:60,name:'Altmışlık',polarity:1},
 {angle:90,name:'Kare',polarity:-1}, {angle:120,name:'Üçgen',polarity:1},
 {angle:180,name:'Karşıt',polarity:-.85},
];
const focuses = [
 {name:'Kendini ifade etme',title:'Kendi isteğini açıkça söyle.',soft:'Kendini göstermek için küçük bir adım atabilirsin.',body:'Ne istediğini kısa ve açık bir cümleyle anlat. Kendini kanıtlamak için her sorumluluğu üstlenme.',do:'Kendi isteğini söylemek',dont:'Kendini kanıtlamaya çalışmak'},
 {name:'İlişkiler',title:'Yakınlık kurarken kendi sınırlarını koru.',soft:'Birbirinizi anlamak için açıkça konuşun.',body:'İlişkinde neye ihtiyacın olduğunu söyle ve karşı tarafı dinle. Tahmin yürütmek yerine ne düşündüğünü sor.',do:'Açık konuşmak',dont:'Karşındakinin ne düşündüğünü tahmin etmek'},
 {name:'İletişim ve öğrenme',title:'Her sorunu aynı anda çözmek zorunda değilsin.',soft:'Merak ettiğin soruyu sor ve farklı görüşleri dinle.',body:'Düşüncelerini yaz veya merak ettiğin bir konuyu araştır. Dikkatini bir işe ver; tahmin ettiğin şeyleri gerçek bilgilerden ayır.',do:'Soru sormak',dont:'Her konuya aynı anda yetişmek'},
 {name:'Zaman ve para',title:'Acele karar vermeden önce imkânlarını kontrol et.',soft:'Zamanını ve bütçeni önceliklerine göre düzenle.',body:'Zamanını, emeğini ve paranı neye harcadığına bak. Değiştirmek istediğin bir alışkanlık için uygulanabilir bir plan yap.',do:'Zamanını ve bütçeni kontrol etmek',dont:'Düşünmeden büyük karar almak'},
 {name:'Hedefler',title:'İlerlemek için önce yükünü azalt.',soft:'Bir hedef seç ve ilk adımı belirle.',body:'Hedefini küçük adımlara böl ve önce birini tamamla. Dinlenmeyi de planına ekle.',do:'Bir öncelik belirlemek',dont:'Değerini yalnızca başarılarınla ölçmek'},
 {name:'Dinlenme',title:'Ne hissettiğini anlamak için kısa bir ara ver.',soft:'Dinlenmek yeniden toparlanmana yardımcı olabilir.',body:'Herkese yetişmeye çalışmadan önce kendine nasıl olduğunu sor. Bir mola ver ve seni neyin yorduğunu düşün.',do:'Mola vermek',dont:'Başkalarının sorunlarını üstlenmek'},
];
const sunLenses = [
 'Başlama isteğini bir işe yönelt.', 'Sana iyi gelen bir alışkanlığı sürdür.',
 'Merak ettiğin bir soruya odaklan.', 'Yakınlarına destek olurken kendi ihtiyaçlarını unutma.',
 'Yaratıcı bir uğraşa zaman ayır.', 'Dikkatli olmakla kusursuz olmaya çalışmak arasındaki farkı gözet.',
 'Anlaşmaya çalışırken kendi tercihini de söyle.', 'Bir konuyu anlamaya çalışırken her şeyi kontrol etmeye çalışma.',
 'Öğrenmek istediğin bir konuda ilk adımı at.', 'Üstlenebileceğin sorumluluğa gerçekçi bir sınır koy.',
 'Farklı fikrini başkalarının anlayabileceği şekilde anlat.', 'Hayal ettiğin bir şey için uygulanabilir bir adım seç.',
];
const moonLenses = ['Hislerini anlatmadan önce kısa bir süre dur.','Seni rahatlatan tanıdık bir uğraşa zaman ayır.','Hislerini konuşmak veya yazmak iyi gelebilir.','Güvendiğin biriyle konuşmayı dene.','Sevdiğin bir uğraşı paylaşmak iyi gelebilir.','Küçük bir düzenleme yap; kendine fazla yüklenme.','Karşındakini dinlerken kendi ihtiyacını da anlat.','Güvenmediğin bir konuda sınırını açıkça belirt.','Farklı bir ortam veya yeni bir uğraş sana iyi gelebilir.','Yardım istemeyi ve dinlenmeyi ihmal etme.','Yalnız kalmaya ihtiyaç duyuyorsan bunu açıkça söyle.','Başkalarının hisleriyle kendi hislerini ayırmaya çalış.'];
const moonActions = ['Kısa bir yürüyüş','Rahatlatıcı bir alışkanlık','Düşüncelerini yazmak','Güvendiğin biriyle konuşmak','Sevdiğin bir uğraş','Küçük bir düzenleme','Karşılıklı dinlemek','Duygunu açıkça anlatmak','Farklı bir şey denemek','Dinlenmeyi planlamak','Kendine zaman ayırmak','Hislerini anlamaya çalışmak'];
const moonPauses = ['Acele tepki vermek','Değişikliğe karşı çıkmak','Dikkatini dağıtmak','Kırgınlığını saklamak','Onay beklemek','Kendine sert davranmak','Herkesi memnun etmek','Karşındakini sınamak','İhtiyacını küçümsemek','Her işi üstlenmek','Duygularını görmezden gelmek','Sınırlarını unutmak'];
const ascActions = ['Küçük bir adım atmak','Planını sağlamlaştırmak','Biriyle konuşmak','Rahat hissedeceğin bir ortam','Yaptığını paylaşmak','Bir işi kolaylaştırmak','Kendi tercihini söylemek','Sınırını açıkça belirtmek','Farklı bir yol denemek','Gerçekçi bir plan yapmak','Yeni bir yöntem denemek','Nazikçe sınır koymak'];

type Evidence = GuideEvidence;
function suggestions(items:string[]){return [...new Set([...items,'Küçük bir adım atmak','Neye ihtiyacın olduğunu düşünmek'])].slice(0,3);}
function pauses(items:string[]){return [...new Set([...items,'Kendini kıyaslamak','Her şeye yetişmeye çalışmak'])].slice(0,3);}
function add(vector:number[], source:readonly number[], weight:number){source.forEach((v,i)=>vector[i]+=v*weight);}
function aspectBetween(a:number,b:number,limit:number){
 const separation=Math.abs(mod(a-b+180)-180);
 return aspectRules.map(rule=>({...rule,orb:Math.abs(separation-rule.angle)})).find(rule=>rule.orb<=limit);
}
export function samplePositions(sky:Sky){
 // Existing/stale payloads can safely fall back to the declared midpoint.
 return sky.samples.every(day=>day.positions?.length)?sky.samples.map(day=>({date:day.date,positions:day.positions})):[{date:sky.sampleDate,positions:sky.positions}];
}
export function personalGuide(sky:Sky,chart:Chart){
 const focus=Array(6).fill(0) as number[],net=Array(6).fill(0) as number[];
 const sun=chart.positions[0],moon=chart.positions[1];
 add(focus,signWeights[sun.sign],.15);
 // Without a birth time, the noon Moon is approximate and excluded from aspect scoring.
 if(!chart.unknownTime)add(focus,signWeights[moon.sign],.15);
 const ascSign=chart.ascendant===null?null:Math.floor(chart.ascendant/30);
 if(ascSign!==null)add(focus,signWeights[ascSign],.15);
 const targets: Pick<Position,'name'|'longitude'|'house'>[]=chart.positions.filter(p=>!chart.unknownTime||p.name!=='Ay');
 if(chart.ascendant!==null)targets.push({name:'Yükselen',longitude:chart.ascendant,house:1});
 if(chart.midheaven!==null)targets.push({name:'MC',longitude:chart.midheaven,house:ascSign===null?null:Math.floor(mod(chart.midheaven-ascSign*30)/30)+1});
 const samples=samplePositions(sky),evidence=new Map<string,Evidence>(),houseEmphasis=Array(12).fill(0) as number[];
 const signalDays:MoodSignal[][]=[];
 for(const sample of samples){
  const signals:MoodSignal[]=[];signalDays.push(signals);
  for(const transit of sample.positions){
   const rawWeight=transitWeights[transit.name]??.4,weight=rawWeight/samples.length;
   if(ascSign!==null){
    const house=Math.floor(mod(transit.longitude-ascSign*30)/30);
    houseEmphasis[house]+=weight;
    focus[houseFocus[house]]+=weight*.6;
   }
   for(const natal of targets){
    const luminary=['Güneş','Ay','Yükselen','MC'].includes(natal.name);
    const aspect=aspectBetween(transit.longitude,natal.longitude,luminary?6:4);
    if(!aspect)continue;
    const rawStrength=(1-aspect.orb/(luminary?6:4))**2*rawWeight*targetWeight(natal.name),strength=rawStrength/samples.length;
    const polarity=transitPolarity(transit.name,natal.name,aspect.angle);
    const vector=pairVector(natal.name,transit.name);
    signals.push({transit:transit.name,natal:natal.name,aspect:aspect.name,orb:aspect.orb,date:sample.date,strength:rawStrength,polarity,vector,
     houses:ascSign===null?[]:[Math.floor(mod(transit.longitude-ascSign*30)/30)+1,...(natal.house?[natal.house]:[])],source:'natal'});
    add(focus,vector,strength*1.2);add(net,vector,strength*polarity);
    if(polarity<0)focus[5]+=strength*.45;
    const key=`${transit.name}:${natal.name}:${aspect.angle}`,old=evidence.get(key);
    evidence.set(key,{transit:transit.name,natal:natal.name,aspect:aspect.name,
     orb:Math.min(old?.orb??Infinity,aspect.orb),date:!old||aspect.orb<old.orb?sample.date:old.date,
     days:(old?.days??0)+1,strength:(old?.strength??0)+strength,polarity});
   }
  }
 }
 const index=focus.indexOf(Math.max(...focus)),theme=focuses[index];
 const daily=sky.period==='daily'&&samples[0]?dailyPersonalSummary(chart,samples[0],[...evidence.values()],targets):null;
 const strongest=[...evidence.values()].sort((a,b)=>b.strength-a.strength).slice(0,3);
 const selected=daily?.event;
 const displayed=selected?[selected,...strongest.filter(e=>e.transit!==selected.transit||e.natal!==selected.natal||e.aspect!==selected.aspect)].slice(0,3):strongest;
 const house=daily?daily.house:ascSign===null?null:houseEmphasis.indexOf(Math.max(...houseEmphasis))+1;
 const period=sky.period==='daily'?'Bugün':sky.period==='weekly'?'Bu hafta':'Bu ay';
 const lenses=[sunLenses[sun.sign],!chart.unknownTime?moonLenses[moon.sign]:''];
 const personal=`Güneş ${signs[sun.sign].name} · Ay ${signs[moon.sign].name}${chart.unknownTime?' (yaklaşık)':''}${ascSign===null?'':` · Yükselen ${signs[ascSign].name}`}.`;
 return {title:daily?.title??(net[index]<-.25?theme.title:theme.soft),body:daily?.body??`${period} ${theme.name.toLocaleLowerCase('tr')} konusu öne çıkıyor. ${theme.body} ${lenses.filter(Boolean).join(' ')}`,
  do:suggestions(daily?[...daily.do,moonActions[samples[0].positions.find(p=>p.name==='Ay')!.sign]]:[theme.do,chart.unknownTime?'Neye ihtiyacın olduğunu düşünmek':moonActions[moon.sign],ascSign===null?ascActions[sun.sign]:ascActions[ascSign]]),
  dont:pauses(daily?[...daily.dont,moonPauses[samples[0].positions.find(p=>p.name==='Ay')!.sign]]:[theme.dont,chart.unknownTime?'Kesin sonuç varsaymak':moonPauses[moon.sign],ascSign===null?'Doğum saatini tahmin ederek kesin sonuç beklemek':moonPauses[ascSign]]),
  personal,moonSign:signs[sky.positions[1].sign].name,focus:theme.name,house,sampleCount:samples.length,
  evidence:displayed.map(e=>({...e,orb:Math.round(e.orb*100)/100})),scores:scoreMoods(signalDays)};
}

// General or Sun-sign readings use sky-to-sky aspects and explicitly named solar houses.
// They do not fabricate natal planets or a personal ascendant.
export function generalMood(sky:Sky,sign:number|null){
 const days:MoodSignal[][]=[];
 for(const sample of samplePositions(sky)){
  const signals:MoodSignal[]=[],positions=[...sample.positions].sort((a,b)=>a.name.localeCompare(b.name));days.push(signals);
  for(const [i,a] of positions.entries())for(const b of positions.slice(i+1)){
   const aspect=aspectBetween(a.longitude,b.longitude,4);if(!aspect)continue;
   const strength=(1-aspect.orb/4)**2*.5*Math.sqrt((transitWeights[a.name]??.4)*(transitWeights[b.name]??.4));
   signals.push({transit:a.name,natal:b.name,aspect:aspect.name,orb:aspect.orb,date:sample.date,strength,
    polarity:transitPolarity(a.name,b.name,aspect.angle),vector:planetWeights[a.name].map((v,i)=>(v+planetWeights[b.name][i])/2),
    houses:sign===null?[]:[(a.sign-sign+12)%12+1,(b.sign-sign+12)%12+1],source:'sky'});
  }
 }
 return scoreMoods(days);
}
