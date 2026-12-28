'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {useEffect,useState} from 'react';
import {useAuth,useClerk} from '@clerk/nextjs';
import type {Sky} from '@/lib/astrology';
import {matchesSession,type AccountIdentity} from '@/lib/account';
import {api} from '@/lib/api-client';
import {viewFromHash} from '@/lib/navigation';
import {AuthWaiting} from './auth-waiting';
import {useViewHash} from './use-navigation';

const WelcomeAssistant = dynamic(() => import('./assistant').then(m=>m.Assistant),{ssr:false});
const Astral = dynamic(() => import('./astral'), {
  loading: () => <main className="auth-screen"><p role="status">Astral açılıyor…</p></main>,
});

export function AccountBoundary({initialSky}:{initialSky:Sky}) {
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const [exploring,setExploring]=useState(false);
  const section = viewFromHash(useViewHash());
  if(exploring)return <Astral key="unverified-guest" initialSky={initialSky} user={null} admin={false}/>;
  if(!isLoaded)return <AccountLoading onExplore={()=>setExploring(true)}/>;
  if(!isSignedIn||!userId||!sessionId){
    return section ? <Astral key="guest" initialSky={initialSky} user={null} admin={false}/> : <CleanWelcome/>;
  }
  // Remount all profile, chart, social and saved-reading state on an identity change.
  return <VerifiedAccount key={`${userId}:${sessionId}`} userId={userId} sessionId={sessionId} initialSky={initialSky} onExplore={()=>setExploring(true)}/>;
}

function VerifiedAccount({userId,sessionId,initialSky,onExplore}:{userId:string;sessionId:string;initialSky:Sky;onExplore:()=>void}) {
  const {signOut}=useClerk();
  const [account,setAccount]=useState<AccountIdentity|null>(null);
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try{
        const validation=await api<{ready:boolean}>('auth/status','GET',undefined,controller.signal);
        if(!validation.ready){
          const section = viewFromHash(window.location.hash) ?? 'profile';
          if(!controller.signal.aborted)window.location.replace(`/sign-in?next=${encodeURIComponent(`/#${section}`)}`);
          return;
        }
        const data=await api<AccountIdentity>('me','GET',undefined,controller.signal);
        if(!matchesSession(data,userId,sessionId))throw new Error('Oturum değişti. Devam etmek için hesabını yeniden doğrula.');
        if(!controller.signal.aborted)setAccount(data);
      }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Hesabın yüklenemedi.');}
    }
    void load();
    return()=>controller.abort();
  },[userId,sessionId,attempt]);
  if(error)return <main className="page"><section className="editorial-empty" role="alert"><h1>Hesabına güvenle devam et.</h1><p>{error}</p><button className="button" onClick={()=>{setError('');setAttempt(a=>a+1)}}>Tekrar dene</button><button className="button text" onClick={()=>void signOut({redirectUrl:'/sign-in'})}>Kendi hesabımla giriş yap</button></section></main>;
  if(!account)return <AccountLoading onExplore={onExplore}/>;
  return <Astral initialSky={initialSky} user={account.user} admin={account.admin}/>;
}

function CleanWelcome(){
  return <main className="auth-screen clean-welcome">
    <Link className="brand" href="/">ASTRAL</Link>
    <section className="editorial-empty">
      <h1>Gökyüzün sana ait.</h1>
      <p>Günlük gökyüzünü keşfet. Doğum haritanı ve tarot açılımlarını hesabında sakla.</p>
      <div className="welcome-actions">
        <Link className="deep-button" href="/sign-in">GİRİŞ YAP</Link>
        <Link className="button" href="/sign-up">HESAP OLUŞTUR</Link>
      </div>
      <a className="editorial-link welcome-explore" href="#discover">Hesap oluşturmadan keşfet</a>
      <a className="editorial-link welcome-explore" href="#wrapped">2026 Wrapped’ını keşfet ✦</a>
      <a className="editorial-link welcome-explore" href="#reading">Yaşam rehberini oluştur ↗</a>
    </section>
    <WelcomeAssistant profile={null} signedIn={false}/>
  </main>;
}

function AccountLoading({onExplore}:{onExplore:()=>void}){return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link><AuthWaiting message="Hesabın kontrol ediliyor…" onExplore={onExplore}/></main>}
