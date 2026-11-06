// Direction is an editorial reading of the aspect, not a probability of an event.
// Transit activation and cross-chart complementarity deliberately use different rules.
export function transitPolarity(a:string,b:string,angle:number){
 if(angle===60)return .7;
 if(angle===120)return .9;
 if(angle===90)return -1;
 if(angle===180)return -.85;
 if([a,b].includes('Satürn'))return -.35;
 if([a,b].includes('Plüton'))return -.3;
 // Change / idealisation can be intense without being unambiguously favourable.
 if([a,b].some(p=>p==='Uranüs'||p==='Neptün'))return 0;
 if([a,b].includes('Mars')&&[a,b].some(p=>p==='Ay'||p==='Merkür'))return -.3;
 if([a,b].some(p=>p==='Venüs'||p==='Jüpiter'))return .5;
 return 0;
}
// Astrotheme publishes aspect importance separately from beneficial/difficult direction.
// These relative weights are a declared modelling choice, not an industry standard.
export const synastryImportance=(angle:number)=>angle===0?1.2:angle===60?.6:.75;
