'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useAuth} from '@clerk/nextjs';
import {api} from '@/lib/api-client';
import {AuthWaiting} from '../../auth-waiting';
export default function CompleteLogin(){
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
        window.location.replace(next==='producer'?'/#producer':next==='tarot'?'/#tarot':'/#profile');
      }catch(e){setError(e instanceof Error?e.message:'Giriş doğrulanamadı.');}
    }
    void complete();
  },[isLoaded,isSignedIn]);
  return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link>{error?<section className="editorial-empty" role="alert"><h1>Kendi hesabınla devam et.</h1><p>{error}</p><Link className="button" href="/sign-in">Giriş yap</Link></section>:<AuthWaiting message="Hesabın bu cihazda doğrulanıyor…"/>}</main>;
}
