'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useAuth,useClerk} from '@clerk/nextjs';
import type {Sky} from '@/lib/astrology';
import {matchesSession,type AccountIdentity} from '@/lib/account';
import {api} from '@/lib/api-client';
import {AuthWaiting} from './auth-waiting';
import Astral from './astral';

export function AccountBoundary({initialSky}:{initialSky:Sky}) {
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const [exploring,setExploring]=useState(false);
  if(exploring)return <Astral key="unverified-guest" initialSky={initialSky} user={null} admin={false}/>;
  if(!isLoaded)return <AccountLoading onExplore={()=>setExploring(true)}/>;
  if(!isSignedIn||!userId||!sessionId)return <CleanWelcome key="guest" initialSky={initialSky}/>;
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
        if(!validation.ready){if(!controller.signal.aborted)window.location.replace('/sign-in?clean=1');return;}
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

function CleanWelcome({initialSky}:{initialSky:Sky}){
  const [exploring,setExploring]=useState(false);
  if(exploring)return <Astral initialSky={initialSky} user={null} admin={false}/>;
  return <main className="auth-screen clean-welcome"><Link className="brand" href="/">ASTRAL</Link><section className="editorial-empty"><span className="mono-label">KENDİ GÖKYÜZÜNE HOŞ GELDİN</span><h1>Gökyüzün sana ait.</h1><p>Yeniysen hesabını oluştur. Daha önce kayıt olduysan kendi hesabınla giriş yap; haritan ve kaydettiklerin seni bekliyor.</p><div className="welcome-actions"><Link className="deep-button" href="/sign-in">GİRİŞ YAP</Link><Link className="button" href="/sign-up">HESAP OLUŞTUR</Link></div><button className="editorial-link" onClick={()=>setExploring(true)}>Hesap oluşturmadan keşfet</button></section></main>;
}

function AccountLoading({onExplore}:{onExplore:()=>void}){return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link><AuthWaiting message="Hesabın kontrol ediliyor…" onExplore={onExplore}/></main>}
