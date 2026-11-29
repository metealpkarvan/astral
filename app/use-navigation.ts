'use client';
import {useSyncExternalStore} from 'react';
import {navigationFromHash,type View} from '@/lib/navigation';
function subscribe(wake:()=>void){window.addEventListener('popstate',wake);window.addEventListener('hashchange',wake);return()=>{window.removeEventListener('popstate',wake);window.removeEventListener('hashchange',wake);};}
const snapshot=()=>window.location.hash;
const serverSnapshot=()=>'';
export function useViewHash(){return useSyncExternalStore(subscribe,snapshot,serverSnapshot);}
export function useNavigation(){return navigationFromHash(useViewHash());}
export function navigate(next:View){
 const hash=`#${next==='experts'?'community':next}`;
 if(window.location.hash!==hash){window.history.pushState(null,'',hash);window.dispatchEvent(new Event('hashchange'));}
 window.scrollTo({top:0,behavior:'instant'});
}
