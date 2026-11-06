import {tarotDeck,type Draw} from './tarot';

export type TarotTopic='general'|'love'|'career';
export type TarotInterpretation={version:number;title:string;summary:string;cards:{position:string;name:string;reversed:boolean;meaning:string;context:string;question:string}[];connections:string[];action:string};
export type TarotReading={id:string;createdAt:string;draws:Draw[];topic:TarotTopic;intention:string;interpretation?:TarotInterpretation};
export type TarotCount=1|3;
export type TarotSpreadState={status:'idle'|'selecting'|'complete';remaining:number;session:{id:string;count:number;topic:TarotTopic;intention:string}|null;reading:TarotReading|null};
export type TarotState=TarotSpreadState & {day:string;availableAt:string;totalRemaining:number;spreads:Record<TarotCount,TarotSpreadState>};

const positions=['Geçmiş','Şimdi','Olasılıklar'];
const topicContexts={
 general:['Geçmişte yaşadıklarının bugünkü kararlarını nasıl etkilediğini düşün.','Şu anda seni meşgul eden konuya ve neye ihtiyacın olduğuna bak.','Bu kartı, bundan sonra deneyebileceğin bir yol olarak değerlendir.'],
 love:['Önceki ilişkilerinden veya yaşadıklarından öğrendiklerini düşün.','İlişkinde ne istediğini ve bunu nasıl anlattığını değerlendir.','İlişkinde farklı yapabileceğin bir şey düşün. Bu kart, karşı tarafın hislerini kesin olarak söylemez.'],
 career:['Önceki çalışmalarının ve kararlarının bugünkü durumuna etkisine bak.','İşinde veya hedefinde şu anda yapabileceğin bir adımı seç.','Hedefine yaklaşmak için deneyebileceğin bir yol düşün. Sonuç, koşullarına ve kararlarına bağlıdır.'],
};
const majorActions=[
 'Denemek istediğin bir şey için küçük bir ilk adım at.',
 'Yapabildiğin bir şeyi seç ve ertelediğin işte kullan.',
 'Birkaç dakika durup ne hissettiğini yaz.',
 'Kendine veya önem verdiğin bir işe zaman ayır.',
 'Bir sorumluluğunu ve koymak istediğin bir sınırı netleştir.',
 'Deneyimli birinden görüş al; kendi kararını kendi koşullarına göre ver.',
 'Bir karar vermeden önce senin için önemli olan üç şeyi yaz.',
 'Bir hedef seç ve bir sonraki adımını belirle.',
 'Zorlandığın bir konuda kendine daha sabırlı davran.',
 'Sakin bir anda düşüncelerini gözden geçir.',
 'Değişen bir koşula göre planını güncelle.',
 'Bir karar için eksik olan bilgiyi tamamla.',
 'İlerlemeyen bir işte farklı bir yöntem dene.',
 'Sana iyi gelmeyen bir alışkanlığı değiştirmek için küçük bir adım at.',
 'Gününde işe ve dinlenmeye ayırdığın zamanı dengele.',
 'Seni zorlayan bir alışkanlığı belirle ve değiştirebileceğin bir davranış seç.',
 'Planında işe yaramayan bir kısmı değiştir.',
 'Seni rahatlatan bir uğraşa kısa bir zaman ayır.',
 'Karar vermeden önce bir tahminini doğrula.',
 'Keyif aldığın bir şeyi yap veya sevdiğin biriyle güzel bir anını paylaş.',
 'Geçmişteki bir deneyimden öğrendiğini bugün nasıl kullanacağını düşün.',
 'Yarım kalan küçük bir işi tamamla.',
];
function suit(id:number){return id<22?null:Math.floor((id-22)/14);}
const suitNames=['Değnek','Kupa','Kılıç','Tılsım'];
const suitActions=['Bir fikri denemek için küçük bir adım at.','Ne hissettiğini güvendiğin birine açıkça anlat.','Doğru olduğunu düşündüğün bir bilgiyi kontrol et.','Zamanını veya bütçeni düzenlemek için bir plan yap.'];

export function interpretTarot(draws:Draw[],topic:TarotTopic):TarotInterpretation{
 if(![1,3].includes(draws.length)||new Set(draws.map(d=>d.id)).size!==draws.length||draws.some(d=>!Number.isInteger(d.id)||!tarotDeck[d.id]||typeof d.reversed!=='boolean'))throw new Error('Geçersiz tarot açılımı.');
 const cards=draws.map((draw,i)=>{
  const card=tarotDeck[draw.id],position=draws.length===1?'Günün mesajı':positions[i];
  const context=draws.length===1?'':topicContexts[topic][i];
  return {position,name:card.name,reversed:draw.reversed,meaning:draw.reversed?card.reversed:card.upright,context,question:card.question};
 });
 const counts=[0,0,0,0];let majors=0;
 draws.forEach(d=>{const group=suit(d.id);if(group===null)majors++;else counts[group]++;});
 const dominant=counts.indexOf(Math.max(...counts)),connections:string[]=[];
 if(draws.length===3){

  if(Math.max(...counts)>=2)connections.push(`Açılımda ${suitNames[dominant]} kartları daha fazla. Bu yüzden ${['harekete geçme ve yeni fikirleri deneme','duygular ve ilişkiler','düşünceler, konuşmalar ve kararlar','iş, para ve günlük sorumluluklar'][dominant]} bu yorumda daha çok öne çıkıyor.`);
  else if(majors>=2)connections.push('Büyük Arkana kartları daha fazla. Yorum, günlük ayrıntılardan çok hayatındaki önemli kararlar ve değişiklikler üzerinde duruyor.');
  else connections.push('Kartlar farklı gruplardan geldi. Yorumda duyguların, düşüncelerin ve günlük sorumlulukların birlikte değerlendiriliyor.');
 }
 const reversed=draws.filter(d=>d.reversed).length;
 if(reversed)connections.push(`${reversed===1?'Bir kart ters geldi.':'Birden fazla kart ters geldi.'} Bu, kötü bir şey olacağı anlamına gelmez. Ters yorum, zorlandığın veya yeniden düşünmen gereken bir durumu ele alır.`);
 const current=cards[draws.length===1?0:1];
 return {version:2,title:draws.length===1?'Günün tarot yorumu':'Üç kartın yorumu',
  summary:draws.length===1?`Bu yorum ${topic==='love'?'ilişkilerin':topic==='career'?'işin ve hedeflerin':'bugün yaşadıkların'} için hazırlandı.`:`Bu açılımı ${topic==='love'?'ilişkilerin':topic==='career'?'işin ve hedeflerin':'bugün yaşadıkların'} açısından okuyabilirsin. En çok öne çıkan kart: ${current.name}.`,
  cards,connections,action:`Bugüne bir adım: ${counts[dominant]?suitActions[dominant]:majorActions[draws[draws.length===1?0:1].id]}`};
}

export function readableTarot(draws:Draw[],topic:TarotTopic,saved?:TarotInterpretation){
 // Refresh v1 wording on screen without redrawing cards or modifying saved history.
 return saved&&saved.version>=2?saved:interpretTarot(draws,topic);
}
