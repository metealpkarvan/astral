'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';

export function AuthWaiting({message,onExplore}:{message:string;onExplore?:()=>void}){
  const [slow,setSlow]=useState(false);
  useEffect(()=>{
    const timer=setTimeout(()=>setSlow(true),12_000);
    return()=>clearTimeout(timer);
  },[]);
  if(!slow)return <p role="status" aria-live="polite">{message}</p>;
  return <section className="editorial-empty" aria-labelledby="auth-wait-title">
    <h1 id="auth-wait-title">Bağlantı biraz gecikti.</h1>
    <p role="status">Hesap bilgilerine henüz ulaşılamadı. Yeniden deneyebilir veya Astral’i hesapsız keşfedebilirsin.</p>
    <div className="recovery-actions">
      <button className="deep-button" onClick={()=>window.location.reload()}>YENİDEN DENE</button>
      {onExplore?<button className="button" onClick={onExplore}>Hesapsız keşfet</button>:<Link className="button" href="/">Ana sayfaya dön</Link>}
    </div>
  </section>;
}
