import Link from 'next/link';
import { AuthEntry } from '../../auth-entry';
import { SignUp } from '@clerk/nextjs';
import { authDestination } from '@/lib/navigation';
export const dynamic = 'force-dynamic';
export default async function SignUpPage({searchParams}:{searchParams:Promise<{next?:string}>}){
  const {next} = await searchParams;
  const destination = authDestination(next);
  return <main className="auth-screen"><Link className="brand" href="/">ASTRAL</Link><AuthEntry><SignUp routing="path" path="/sign-up" signInUrl={`/sign-in?next=${encodeURIComponent(`/#${destination}`)}`} forceRedirectUrl={`/auth/complete?next=${destination}`}/></AuthEntry><Link className="auth-back" href={next ? `/#${destination}` : '/'}>{next ? 'Önceki bölüme dön' : 'Ana sayfaya dön'}</Link></main>;
}
