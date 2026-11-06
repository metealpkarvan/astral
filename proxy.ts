import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse,type NextRequest,type NextFetchEvent } from 'next/server';
// Keep Clerk's browser API and scripts on the application's own origin.
const authenticate=clerkMiddleware({frontendApiProxy:{enabled:true}});
export default function proxy(request:NextRequest,event:NextFetchEvent){
  const oldAddress=request.headers.get('host')?.toLowerCase()==='astral-metealp.vercel.app';
  if(oldAddress&&(request.method==='GET'||request.method==='HEAD')&&!request.nextUrl.pathname.startsWith('/api/')){
    const destination=new URL(request.nextUrl.pathname,'https://astral-inky.vercel.app');
    for(const [key,value] of request.nextUrl.searchParams){
      // Redirect public links without transferring development auth credentials.
      if(!key.startsWith('__clerk')&&key!=='__session'&&key!=='__client')destination.searchParams.append(key,value);
    }
    return NextResponse.redirect(destination,308);
  }
  return authenticate(request,event);
}
export const config = {matcher: ['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)', '/(api|trpc)(.*)', '/__clerk/(.*)']};
