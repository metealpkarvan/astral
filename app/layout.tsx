import type { Metadata, Viewport } from 'next';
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
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="tr" className="dark"><body>{children}</body></html>}
