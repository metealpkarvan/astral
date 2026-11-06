import Link from 'next/link';
import { AuthEntry } from '../../auth-entry';
import { SignUp } from '@clerk/nextjs';
export const dynamic = 'force-dynamic';
export default async function SignUpPage({searchParams}:{searchParams:Promise<{next?:string}>}){
  const {next} = await searchParams;
  const destination = next === '/#producer' || next === '/#tarot' ? next : '/#profile';
  return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link><AuthEntry><SignUp routing="path" path="/sign-up" signInUrl={`/sign-in?next=${encodeURIComponent(destination)}`} forceRedirectUrl={`/auth/complete?next=${destination==='/#producer'?'producer':destination==='/#tarot'?'tarot':'profile'}`}/></AuthEntry><Link className="auth-back" href="/">Ana sayfaya dön</Link></main>;
}
