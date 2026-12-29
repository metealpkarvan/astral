import {periodMood} from '@/lib/period-mood';
import {signs,type Sky} from '@/lib/astrology';
import type {MoodScore} from '@/lib/personal-guide';

const toneLabels={supportive:'Destekleyici',challenging:'Dikkat gerektiriyor',mixed:'Karışık etkiler',neutral:'Belirgin etki yok'};
export function PeriodMood({sky,sign=null,scores}:{sky:Sky;sign?:number|null;scores?:MoodScore[]|null}){
 const ratings=scores??periodMood(sky,sign);
 return <section className="period-mood" aria-label="Sembolik dönem puanları">
  <p className="mood-caption mono-label">{scores?'HARİTANA GÖRE · DÖNEMİN MODU':sign===null?'GÖKYÜZÜNÜN MODU':`${signs[sign].name.toLocaleUpperCase('tr')} · DÖNEMİN MODU`}</p>
  <div className="mood-grid">{ratings.map(({key,label,value,tone})=><div className="mood-item" key={key}>
   <span className="mood-label">{label}</span><span className="mood-value">%{value}</span>
   <div className="mood-track" role="meter" aria-label={`${label} sembolik puanı`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`Yüzde ${value}`}><span style={{transform:`scaleX(${value/100})`}}/></div><span className="mood-tone">{toneLabels[tone]}</span>
  </div>)}</div>
  <details className="mood-method"><summary>Puanlar neye dayanıyor?</summary>
   <p>50 nötr tabandır; belirgin açı yoksa veya destek ile gerilim dengedeyse bu değer görünür. Destekleyici açılar puanı yükseltir, zorlayıcı açılar düşürür. Yoğun hareketlilik tek başına yüksek puan anlamına gelmez. Kavuşum gezegen çiftine göre değerlendirilir; Uranüs veya Neptün kavuşumları otomatik olumlu sayılmaz. Katsayılar Astral’in model seçimleridir, ölçülmüş başarı oranı değildir. Hafta ve ay değerleri, dönemdeki günlük puanların ortalamasıdır.</p>
   {ratings.map(score=><article key={score.key}><h3>{score.label} · {toneLabels[score.tone]}</h3>{score.factors.length?score.factors.map(f=><p key={`${f.transit}-${f.natal}-${f.aspect}`}><strong>{f.transit} · {f.aspect} · {f.source==='natal'?'Doğum ':''}{f.natal}</strong><br/>{f.polarity>0?'Destekleyici':f.polarity<0?'Zorlayıcı':'Nötr'} açı · {f.days} günün hesabında görülüyor · en küçük açı farkı (orb) {f.orb.toFixed(2)}° ({new Date(f.date).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'})}).</p>):<p>Bu konuda puanı belirgin biçimde değiştiren bir açı yok.</p>}</article>)}
  </details>
  <p className="mood-note">{scores?'Puanlar, gezegen hareketleri ile doğum haritan arasındaki açılara göre hazırlanır. Bir sonucun gerçekleşme yüzdesini göstermez.':'Puanlar, gökyüzündeki gezegen açılarına'+(sign===null?'':' ve Güneş burcuna göre yorumlanan evlere')+' dayanır. Bir sonucun gerçekleşme yüzdesini göstermez.'}</p>
 </section>;
}
