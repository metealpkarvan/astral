'use client';
import {useEffect,useState,useRef} from 'react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {startSkyRefresh} from '@/lib/sky-refresh';
import type {Member} from '@/lib/social';
import {FriendCompatibility} from './friend-compatibility';
import {FriendDailyUpdates} from './friend-updates';
import {FriendStatus} from './presence';
import {MemberAvatar,Portrait} from './portrait';
export type FriendTab='updates'|'compatibility'|'chart';
export function FriendProfile({member,initialTab='updates',busy,onRemove}:{member:Member;initialTab?:FriendTab;busy:boolean;onRemove:(member:Member)=>void}){
 const [fresh,setFresh]=useState(member),[error,setError]=useState('');
 useEffect(()=>startSkyRefresh<Member>({
  async load(signal){const response=await fetch(`/api/friends/members/${member.handle}`,{credentials:'same-origin',cache:'no-store',signal});if([401,403,404].includes(response.status))setFresh(previous=>({...previous,connection:'none',bigThree:null,chart:null,compatibility:null,updates:null}));if(!response.ok)throw new Error('Profil yenilenemedi.');return response.json();},
  onStart(){},onData(value){if(value.handle===member.handle){setFresh(value);setError('');}},onError(){setError('Güncel bilgiler yenilenemedi. Son yüklenen yorumlar gösteriliyor.');},onFinish(){},visible:()=>document.visibilityState==='visible',
  subscribe(wake){document.addEventListener('visibilitychange',wake);for(const event of ['focus','pageshow','online'])window.addEventListener(event,wake);return()=>{document.removeEventListener('visibilitychange',wake);for(const event of ['focus','pageshow','online'])window.removeEventListener(event,wake);};},
 }),[member.handle]);
 return <FriendProfileView member={fresh} initialTab={initialTab} busy={busy} onRemove={onRemove} error={error}/>;
}
export function FriendProfileView({member:fresh,initialTab='updates',busy,onRemove,error=''}:{member:Member;initialTab?:FriendTab;busy:boolean;onRemove:(member:Member)=>void;error?:string}){
 const tabsRoot=useRef<HTMLDivElement>(null);
 function showPanel(){const root=tabsRoot.current;if(!root)return;const header=document.querySelector('.site-header')?.getBoundingClientRect().height||0;const top=root.getBoundingClientRect().top;if(top<header)window.scrollTo({top:window.scrollY+top-header,behavior:'instant'});}

 if(!fresh.chart||fresh.connection!=='accepted')return <div className="friend-locked"><h2>Bu arkadaşlık artık aktif değil.</h2><p>Ayrıntılı harita ve uyum için karşılıklı kabul edilmiş bir arkadaşlık gerekir.</p></div>;
 return <div className="friend-profile"><header className="member-profile-header"><MemberAvatar name={fresh.displayName}/><h1>{fresh.displayName}</h1><p>@{fresh.handle}</p><FriendStatus member={fresh}/>{fresh.bigThree&&<div className="member-three"><span>☉ {fresh.bigThree.sun}</span><span>☽ {fresh.bigThree.moon||'Saat gerekli'}</span><span>↑ {fresh.bigThree.ascendant||'Saat gerekli'}</span></div>}{fresh.bio&&<p className="member-bio">{fresh.bio}</p>}</header>
  {error&&<p className="notice" role="status">{error}</p>}
  <Tabs ref={tabsRoot} onValueChange={showPanel} defaultValue={initialTab} className="friend-profile-tabs"><TabsList variant="line" className="friend-tab-list" aria-label="Arkadaş profili bölümleri"><TabsTrigger value="updates">Güncel</TabsTrigger><TabsTrigger value="compatibility">Uyum</TabsTrigger><TabsTrigger value="chart">Harita</TabsTrigger></TabsList>
   <TabsContent value="updates">{fresh.updates?<FriendDailyUpdates updates={fresh.updates} name={fresh.displayName}/>:<p className="notice">Günlük karşılaştırma yükleniyor.</p>}</TabsContent>
   <TabsContent value="compatibility">{fresh.compatibility?<FriendCompatibility comparison={fresh.compatibility} name={fresh.displayName}/>:<p className="notice">Uyum için iki kişinin de kayıtlı doğum profili gerekli.</p>}</TabsContent>
   <TabsContent value="chart"><div className="friend-chart-title"><span className="mono-label">DOĞUM HARİTASI</span></div><Portrait chart={fresh.chart} friend/></TabsContent>
  </Tabs><div className="friend-profile-actions"><span className="tiny-note">Doğum tarihi, saati, yeri ve hesap iletişim bilgileri paylaşılmaz.</span><button className="editorial-link" disabled={busy} onClick={()=>onRemove(fresh)}>Arkadaşlığı kaldır</button></div>
 </div>;
}
