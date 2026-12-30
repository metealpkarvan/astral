'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {Suspense,use,useEffect,useState} from 'react';
import {useAuth,useClerk} from '@clerk/nextjs';
import type {Sky} from '@/lib/astrology';
import {matchesSession,type AccountData} from '@/lib/account';
import {api,ApiError} from '@/lib/api-client';
import {viewFromHash} from '@/lib/navigation';
import {AuthWaiting} from './auth-waiting';
import {useViewHash} from './use-navigation';

const WelcomeAssistant = dynamic(() => import('./assistant').then(m=>m.Assistant),{ssr:false});
const Astral = dynamic(() => import('./astral'), {
  loading: () => <main className="auth-screen"><p role="status">Astral açılıyor…</p></main>,
});

type InitialAccount = Promise<AccountData|null>;
export function AccountBoundary({initialSky,initialAccount}:{initialSky:Sky;initialAccount?:InitialAccount}) {
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const [exploring,setExploring]=useState(false);
  const section = viewFromHash(useViewHash());
  useEffect(()=>{
    if(section || initialAccount)void import('./astral').catch(()=>{});
  },[section,initialAccount]);
  if(exploring)return <Astral key="unverified-guest" initialSky={initialSky} user={null} admin={false}/>;
  if(!isLoaded && initialAccount)return <AccountLoading onExplore={()=>setExploring(true)}/>;
  if(!isLoaded||!isSignedIn||!userId||!sessionId){
    return section ? <Astral key="guest" initialSky={initialSky} user={null} admin={false}/> : <CleanWelcome/>;
  }
  // Remount all profile, chart, social and saved-reading state on an identity change.
  const onExplore=()=>setExploring(true);
  return <Suspense key={`${userId}:${sessionId}`} fallback={<AccountLoading onExplore={onExplore}/>}>
    <VerifiedAccount userId={userId} sessionId={sessionId} initialSky={initialSky} initialAccount={initialAccount} onExplore={onExplore}/>
  </Suspense>;
}

function VerifiedAccount({userId,sessionId,initialSky,initialAccount,onExplore}:{userId:string;sessionId:string;initialSky:Sky;initialAccount?:InitialAccount;onExplore:()=>void}) {
  const {signOut}=useClerk();
  const snapshot=initialAccount?use(initialAccount):null;
  const [account,setAccount]=useState<AccountData|null>(()=>
    snapshot && matchesSession(snapshot,userId,sessionId) ? snapshot : null
  );
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(account)return;
    const controller=new AbortController();
    async function load(){
      try{
        // Download the app while the server verifies both the Clerk and browser sessions.
        void import('./astral').catch(()=>{});
        const data=await api<AccountData>('me','GET',undefined,controller.signal);
        if(!matchesSession(data,userId,sessionId))throw new Error('Oturum değişti. Devam etmek için hesabını yeniden doğrula.');
        if(!controller.signal.aborted)setAccount(data);
      }catch(e){
        if(controller.signal.aborted)return;
        if(e instanceof ApiError && e.status===401){
          const section = viewFromHash(window.location.hash) ?? 'profile';
          window.location.replace(`/sign-in?next=${encodeURIComponent(`/#${section}`)}`);
          return;
        }
        setError(e instanceof Error?e.message:'Hesabın yüklenemedi.');}
    }
    void load();
    return()=>controller.abort();
  },[userId,sessionId,attempt,account]);
  if(error)return <main className="page"><section className="editorial-empty" role="alert"><h1>Hesabına güvenle devam et.</h1><p>{error}</p><button className="button" onClick={()=>{setError('');setAttempt(a=>a+1)}}>Tekrar dene</button><button className="button text" onClick={()=>void signOut({redirectUrl:'/sign-in'})}>Kendi hesabımla giriş yap</button></section></main>;
  if(!account)return <AccountLoading onExplore={onExplore}/>;
  return <Astral initialSky={initialSky} user={account.user} admin={account.admin} initialAccount={account}/>;
}

function CleanWelcome(){
  return <main className="auth-screen clean-welcome">
    <Link className="brand" href="/">ASTRAL</Link>
    <section className="editorial-empty">
      <h1>Gökyüzün sana ait.</h1>
      <p>Günlük gökyüzünü keşfet. Doğum haritanı ve tarot açılımlarını hesabında sakla.</p>
      <div className="welcome-actions">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Clerk needs a new document with UI enabled. */}
        <a className="deep-button" href="/sign-in">GİRİŞ YAP</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Same form-enabled document as sign-in. */}
        <a className="button" href="/sign-up">HESAP OLUŞTUR</a>
      </div>
      <a className="editorial-link welcome-explore" href="#discover">Hesap oluşturmadan keşfet</a>
      <a className="editorial-link welcome-explore" href="#wrapped">2026 Wrapped’ını keşfet ✦</a>
      <a className="editorial-link welcome-explore" href="#reading">Yaşam rehberini oluştur ↗</a>
    </section>
    <WelcomeAssistant profile={null} signedIn={false}/>
  </main>;
}

function AccountLoading({onExplore}:{onExplore:()=>void}){return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link><AuthWaiting message="Hesabın kontrol ediliyor…" onExplore={onExplore}/></main>}
