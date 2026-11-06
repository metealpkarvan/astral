import * as A from 'astronomy-engine';
import { planets,anglesAt,type Chart } from './astrology.ts';

export type Angle='ASC'|'DSC'|'MC'|'IC';
export type Focus='love'|'resources'|'all';
export type City={name:string;country:string;countryCode?:string|null;latitude:number;longitude:number};
export type GeoPoint=[number,number]; // Longitude, latitude.
export type AstroLine={id:string;planet:string;glyph:string;angle:Angle;color:string;ra:number;dec:number;meridian:number;points:GeoPoint[];segments:GeoPoint[][]};
export const angleNames:Record<Angle,string>={ASC:'Yükselen · kendini ifade',DSC:'Alçalan · karşılaşmalar',MC:'Tepe noktası · meslek ve görünürlük',IC:'Dip noktası · ev ve kökler'};
export const lineColors=['#edc785','#d4dbea','#acb0eb','#eca6b9','#df957b','#a4cda7','#bbab8f','#88c5d4','#9898d4','#bfa3c7'];
const rad=Math.PI/180,earthRadius=6371.0088;
export const wrapLongitude=(x:number)=>((x+180)%360+360)%360-180;
const clamp=(n:number)=>Math.max(-1,Math.min(1,n));
export function horizonLongitude(meridian:number,dec:number,latitude:number,angle:'ASC'|'DSC'):number|null{
 const c=-Math.tan(latitude*rad)*Math.tan(dec*rad);
 if(Math.abs(c)>1+1e-10)return null;
 const h=Math.acos(clamp(c))/rad;
 return wrapLongitude(meridian+(angle==='ASC'?-h:h));
}
export function splitAntimeridian(points:GeoPoint[]):GeoPoint[][]{
 const segments:GeoPoint[][]=[];let current:GeoPoint[]=[];
 for(const p of points){const prev=current.at(-1);if(prev&&Math.abs(p[0]-prev[0])>180){const adjusted=p[0]+(p[0]<prev[0]?360:-360);const edge=adjusted>prev[0]?180:-180;const lat=prev[1]+(p[1]-prev[1])*(edge-prev[0])/(adjusted-prev[0]);current.push([edge,lat]);if(current.length>1)segments.push(current);current=[[-edge,lat]];}current.push(p);}
 if(current.length>1)segments.push(current);return segments;
}
export function astroLines(chart:Chart):AstroLine[]{
 if(chart.unknownTime)throw new Error('Astrokartografi için kesin doğum saati gerekiyor.');
 const date=new Date(chart.utc),gst=A.SiderealTime(date)*15,rotation=A.Rotation_EQJ_EQD(date);
 return planets.flatMap((planet,index)=>{
  // Geocentric true equatorial coordinates of date, including planetary latitude.
  const eq=A.EquatorFromVector(A.RotateVector(rotation,A.GeoVector(planet.body,date,true)));
  const meridian=wrapLongitude(eq.ra*15-gst);
  return (['ASC','DSC','MC','IC'] as Angle[]).map(angle=>{
   let points:GeoPoint[]=[];
   if(angle==='MC'||angle==='IC')points=[[wrapLongitude(meridian+(angle==='IC'?180:0)),-90],[wrapLongitude(meridian+(angle==='IC'?180:0)),90]];
   else{const extent=90-Math.abs(eq.dec);const latitudes=[-extent];for(let lat=Math.ceil(-extent*2)/2;lat<extent;lat+=.5)if(lat>-extent)latitudes.push(lat);latitudes.push(extent);points=latitudes.flatMap(lat=>{const lon=horizonLongitude(meridian,eq.dec,lat,angle);return lon===null?[]:[[lon,lat] as GeoPoint]});}
   return {id:`${planet.body}-${angle}`,planet:planet.name,glyph:planet.glyph,angle,color:lineColors[index],ra:eq.ra,dec:eq.dec,meridian,points,segments:splitAntimeridian(points)};
  });
 });
}
type V=[number,number,number];
const vector=(p:GeoPoint):V=>[Math.cos(p[1]*rad)*Math.cos(p[0]*rad),Math.cos(p[1]*rad)*Math.sin(p[0]*rad),Math.sin(p[1]*rad)];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sphericalDistance=(a:V,b:V)=>Math.acos(clamp(dot(a,b)))*earthRadius;
export function distanceToLine(city:Pick<City,'latitude'|'longitude'>,line:AstroLine):number{
 const p=vector([city.longitude,city.latitude]);const lon=line.meridian*rad;
 // All four angular lines are halves of great circles. Project onto that circle,
 // then check whether the closest foot lies on the correct rising/setting half.
 const meridian=line.angle==='MC'||line.angle==='IC';
 const n:V=meridian?[-Math.sin(lon),Math.cos(lon),0]:[Math.cos(line.dec*rad)*Math.cos(lon),Math.cos(line.dec*rad)*Math.sin(lon),Math.sin(line.dec*rad)];
 const d=dot(p,n),q:V=[p[0]-d*n[0],p[1]-d*n[1],p[2]-d*n[2]],length=Math.hypot(...q);
 if(length>1e-12){const foot:V=[q[0]/length,q[1]/length,q[2]/length];const east=foot[1]*Math.cos(lon)-foot[0]*Math.sin(lon);const facing=foot[0]*Math.cos(lon)+foot[1]*Math.sin(lon);const onHalf=line.angle==='MC'?facing>=-1e-12:line.angle==='IC'?facing<=1e-12:line.angle==='ASC'?east<=1e-12:east>=-1e-12;
 if(onHalf)return Math.asin(clamp(Math.abs(d)))*earthRadius;}
 return Math.min(sphericalDistance(p,vector(line.points[0])),sphericalDistance(p,vector(line.points[line.points.length-1])));
}
export function focusLines(lines:AstroLine[],focus:Focus){if(focus==='all')return lines;return lines.filter(l=>focus==='love'?(l.planet==='Venüs'&&(l.angle==='DSC'||l.angle==='ASC'))||(l.planet==='Ay'&&l.angle==='DSC'):(['Jüpiter','Venüs','Güneş'].includes(l.planet)&&l.angle==='MC'));}
export function cityMatches(city:City,lines:AstroLine[]){return lines.map(line=>({line,distance:distanceToLine(city,line)})).sort((a,b)=>a.distance-b.distance);}
export function rankCities(cities:City[],lines:AstroLine[]){if(!lines.length)return [];return cities.map(city=>({city,nearest:cityMatches(city,lines)[0]})).sort((a,b)=>a.nearest.distance-b.nearest.distance);}
export function relocatedAngles(chart:Chart,city:City){return anglesAt(new Date(chart.utc),city.latitude,city.longitude);}
export function lineMeaning(line:AstroLine){
 const themes:Record<string,string>={'Güneş':'özgüven, yaratıcılık ve hedefler','Ay':'yakın ilişkiler, alışkanlıklar ve kendini güvende hissetme','Merkür':'iletişim, öğrenme ve bağlantılar','Venüs':'ilişkiler, estetik ve kişisel değerler','Mars':'girişim, hareket ve sınır koyma','Jüpiter':'öğrenme ve yeni deneyimler','Satürn':'sorumluluk, sabır ve düzen kurma','Uranüs':'yenilik, bağımsızlık ve değişim','Neptün':'hayal gücü, idealler ve belirsizlik','Plüton':'derinleşme, güç ilişkileri ve dönüşüm'};
 const context:Record<Angle,string>={ASC:'kendini ifade etmen ve yeni ortamlara yaklaşman',DSC:'ilişkilerin ve ortaklıkların',MC:'mesleğin ve hedeflerin',IC:'ev yaşamın ve kendini güvende hissetmen'};
 return `${line.planet}–${line.angle} hattı, ${context[line.angle]} ile ilişkilendirilir. Astrolojide bu gezegenin anlattığı konular: ${themes[line.planet]}. Bu yorum bir olayın gerçekleşeceğini söylemez.`;
}
