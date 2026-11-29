'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {useAuth} from '@clerk/nextjs';
import {api} from '@/lib/api-client';
import {authDestination} from '@/lib/navigation';
import {AuthWaiting} from '../../auth-waiting';
export default function CompleteLogin(){
  const router = useRouter();
  const {isLoaded,isSignedIn}=useAuth();
  const started=useRef(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    if(!isLoaded||started.current)return;
    started.current=true;
    async function complete(){
      try{
        if(!isSignedIn)throw new Error('Devam etmek için kendi hesabınla giriş yap.');
        await api('auth/complete','POST',{});
        const next=new URLSearchParams(window.location.search).get('next');
        window.location.replace(`/#${authDestination(`/#${next ?? ''}`)}`);
      }catch(e){setError(e instanceof Error?e.message:'Giriş doğrulanamadı.');}
    }
    void complete();
  },[isLoaded,isSignedIn]);
  const retryLogin = () => {
    const next = new URLSearchParams(window.location.search).get('next');
    const destination = authDestination(`/#${next ?? ''}`);
    router.push(`/sign-in?next=${encodeURIComponent(`/#${destination}`)}`);
  };
  return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link>{error?<section className="editorial-empty" role="alert"><h1>Kendi hesabınla devam et.</h1><p>{error}</p><button className="button" onClick={retryLogin}>Yeniden giriş yap</button></section>:<AuthWaiting message="Hesabın bu cihazda doğrulanıyor…"/>}</main>;
}
