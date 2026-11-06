// Transparent editorial indices. These are not event probabilities or calibrated statistics.
export const moodThemes = [
 {key:'love',label:'Aşk',weights:[.1,1,.25,.1,0,.1],houses:[5,7,8,11]},
 {key:'career',label:'Kariyer',weights:[.35,0,.45,.15,1,0],houses:[2,6,10,11]},
 {key:'money',label:'Para',weights:[0,.1,.1,1,.45,0],houses:[2,8,10,11]},
 {key:'energy',label:'Enerji',weights:[1,.1,.1,0,.3,.65],houses:[1,5,6,12]},
] as const;
export type MoodFactor={transit:string;natal:string;aspect:string;orb:number;date:string;days:number;weight:number;polarity:number;source:'natal'|'sky'};
export type MoodScore={key:string;label:string;value:number;tone:'supportive'|'challenging'|'mixed'|'neutral';support:number;tension:number;intensity:number;factors:MoodFactor[]};
export type MoodSignal={transit:string;natal:string;aspect:string;orb:number;date:string;strength:number;polarity:number;vector:number[];houses:number[];source:'natal'|'sky'};
const neutralPrior=.6;
export function scoreMoods(days:MoodSignal[][]):MoodScore[]{
 return moodThemes.map(theme=>{
  const norm=theme.weights.reduce<number>((a,b)=>a+b,0),factors=new Map<string,MoodFactor>();
  let score=0,support=0,tension=0,intensity=0;
  for(const signals of days){
   let positive=0,negative=0,activation=0;
   for(const signal of signals){
    const planetary=theme.weights.reduce<number>((sum,v,i)=>sum+v*signal.vector[i],0)/(norm*4);
    const houseRelevance=signal.houses.reduce((sum,house)=>sum+((theme.houses as readonly number[]).includes(house)?1:0),0)/Math.max(1,signal.houses.length);
    const relevance=signal.houses.length ? .85*planetary+.15*houseRelevance : planetary;
    const weight=signal.strength*relevance;
    positive+=weight*Math.max(0,signal.polarity);negative+=weight*Math.max(0,-signal.polarity);activation+=weight;
    if(weight<=0)continue;
    const key=`${signal.transit}:${signal.natal}:${signal.aspect}`,old=factors.get(key);
    factors.set(key,{transit:signal.transit,natal:signal.natal,aspect:signal.aspect,
     orb:Math.min(old?.orb??Infinity,signal.orb),date:!old||signal.orb<old.orb?signal.date:old.date,
     days:(old?.days??0)+1,weight:(old?.weight??0)+weight/days.length,polarity:signal.polarity,source:signal.source});
   }
   // No aspect / activation alone = 50. Pressure can never increase this score.
   // Average daily indices so a busy month is not rewarded for having more days.
   score+=50+45*(positive-negative)/(positive+negative+neutralPrior);
   support+=positive;tension+=negative;intensity+=activation;
  }
  const value=Math.round(score/Math.max(1,days.length)),ordered=[...factors.values()].sort((a,b)=>b.weight*Math.abs(b.polarity)-a.weight*Math.abs(a.polarity)||b.weight-a.weight||`${a.transit}:${a.natal}:${a.aspect}`.localeCompare(`${b.transit}:${b.natal}:${b.aspect}`));
  // Surface both sides of a mixed period rather than showing only its positive aspects.
  const selected:MoodFactor[]=[];
  for(const direction of [1,-1]){const factor=ordered.find(f=>f.polarity*direction>0);if(factor)selected.push(factor);}
  for(const factor of ordered)if(selected.length<3&&!selected.includes(factor))selected.push(factor);
  return {key:theme.key,label:theme.label,value:days.length?value:50,
   tone:support+tension<.03?'neutral':value>=60?'supportive':value<=40?'challenging':'mixed',
   support:support/Math.max(1,days.length),tension:tension/Math.max(1,days.length),intensity:intensity/Math.max(1,days.length),
   factors:selected.sort((a,b)=>b.weight*Math.abs(b.polarity)-a.weight*Math.abs(a.polarity)||b.weight-a.weight).map(f=>({...f,orb:Math.round(f.orb*100)/100}))};
 });
}
