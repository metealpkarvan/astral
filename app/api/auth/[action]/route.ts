import {auth,clerkClient} from '@clerk/nextjs/server';
import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {getProviderUser} from '@/app/auth';
import {browserCookie,loginCookie,browserMatches,startBrowserLogin,completeBrowserLogin} from '@/lib/browser-auth';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(){
  const session=await auth(),jar=await cookies();
  const ready=!!session.userId&&!!session.sessionId&&await browserMatches(jar.get(browserCookie)?.value,{userId:session.userId,sessionId:session.sessionId});
  return NextResponse.json({ready},{headers});
}
export async function POST(request:Request,{params}:{params:Promise<{action:string}>}){
  const url=new URL(request.url);
  if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.includes('application/json'))return NextResponse.json({error:'Giriş isteğinin kaynağı doğrulanamadı.'},{status:403,headers});
  const {action}=await params,jar=await cookies();
  const cookieOptions={httpOnly:true,secure:url.protocol==='https:',sameSite:'lax' as const,path:'/'};
  try{
    if(action==='start'){
      const session=await auth();
      const token=await startBrowserLogin(session.sessionId,jar.get(loginCookie)?.value,jar.get(browserCookie)?.value);
      const response=NextResponse.json({started:true},{headers});
      response.cookies.set(loginCookie,token,{...cookieOptions,maxAge:1800});
      response.cookies.set(browserCookie,'',{...cookieOptions,maxAge:0});
      return response;
    }
    if(action==='complete'){
      const user=await getProviderUser();
      if(!user)return NextResponse.json({error:'Hesabını doğrulayıp giriş yap.'},{status:401,headers});
      if(await browserMatches(jar.get(browserCookie)?.value,user))return NextResponse.json({saved:true},{headers});
      const provider=await clerkClient(),session=await provider.sessions.getSession(user.sessionId);
      const grant=await completeBrowserLogin(jar.get(loginCookie)?.value,user,{...session,sessionId:session.id});
      const response=NextResponse.json({saved:true},{headers});
      response.cookies.set(browserCookie,grant.token,{...cookieOptions,maxAge:grant.maxAge});
      response.cookies.set(loginCookie,'',{...cookieOptions,maxAge:0});
      return response;
    }
    return NextResponse.json({error:'Giriş işlemi bulunamadı.'},{status:404,headers});
  }catch(error){
    const message=error instanceof Error&&/Giriş|giriş|Eski oturum|Bu giriş/.test(error.message)?error.message:'Giriş tamamlanamadı. Lütfen tekrar dene.';
    return NextResponse.json({error:message},{status:403,headers});
  }
}
