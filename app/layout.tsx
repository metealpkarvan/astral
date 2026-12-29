import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { trTR } from '@clerk/localizations';
import './globals.css';
import './editorial.css';
import './life.css';
import './assistant.css';
import './events.css';
import './wrapped.css';
import './visuals.css';
import './motion.css';
export const metadata: Metadata = {
  title:'Astral — Gökyüzünün rehberliğinde', applicationName:'Astral',
  description:'Doğum haritanı keşfet, gökyüzünün güncel hareketlerini takip et ve tarot kartlarını seç. Astroloji, tarot ve onaylı uzmanlar Astral’de.',
  manifest:'/manifest.webmanifest',
  appleWebApp:{capable:true,title:'Astral',statusBarStyle:'black'},
  icons:{icon:[{url:'/favicon.svg',type:'image/svg+xml'},{url:'/icons/favicon-32.png',sizes:'32x32',type:'image/png'}],apple:[{url:'/icons/astral-180.png',sizes:'180x180',type:'image/png'}]},
};
export const viewport: Viewport = {width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#111111'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="tr" className="dark"><body><ClerkProvider dynamic proxyUrl="/__clerk" experimental={{persistClient:false}} localization={{...trTR,signIn:{...trTR.signIn,start:{...trTR.signIn?.start,subtitle:'Astral’e devam etmek için'}},signUp:{...trTR.signUp,start:{...trTR.signUp?.start,subtitle:'Astral’de hesabını oluştur'}}}} signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/auth/complete" signUpFallbackRedirectUrl="/auth/complete" appearance={{variables:{colorPrimary:'#f4f4f1',colorPrimaryForeground:'#111111',colorBackground:'#171717',colorForeground:'#f4f4f1',colorMutedForeground:'#aaaaaa',colorInput:'#222222',colorInputForeground:'#f4f4f1',borderRadius:'0px',fontFamily:'DM Sans, sans-serif'},elements:{card:{border:'1px solid #444'},footer:{background:'#171717'}}}}>{children}</ClerkProvider></body></html>}
