'use client';
import {useEffect,useRef,useState} from 'react';
import {useAuth,useClerk} from '@clerk/nextjs';
import {api} from '@/lib/api-client';
import {AuthWaiting} from './auth-waiting';

// Start a new login once; do not reset the session when Clerk finishes that login.
export function AuthEntry({children}:{children:React.ReactNode}){
  const {isLoaded}=useAuth();
  const {session,signOut}=useClerk();
  const started=useRef(false);
  const [ready,setReady]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    if(!isLoaded||started.current)return;
    started.current=true;
    async function prepare(){
      try{
        await api('auth/start','POST',{});
        if(session){await signOut({redirectUrl:window.location.pathname+window.location.search});return;}
        setReady(true);
      }catch(e){setError(e instanceof Error?e.message:'Giriş hazırlanamadı.');}
    }
    void prepare();
  },[isLoaded,session,signOut]);
  if(error)return <div className="editorial-empty" role="alert"><p>{error}</p><button className="button" onClick={()=>window.location.reload()}>Tekrar dene</button></div>;
  if(!ready)return <AuthWaiting message="Kendi hesabın için temiz giriş hazırlanıyor…"/>;
  return children;
}
