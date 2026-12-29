import { auth, currentUser } from '@clerk/nextjs/server';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { browserCookie,browserMatches } from '@/lib/browser-auth';
export type AppUser = {userId: string; sessionId: string; displayName: string; email: string; fullName: string | null};
async function verifiedProvider(session:{userId:string;sessionId:string}):Promise<AppUser|null>{
  const user = await currentUser();
  if (!user || user.id !== session.userId) return null;
  const primary = user.emailAddresses.find(email => email.id === user.primaryEmailAddressId);
  // Administrator access uses a verified primary email, never identity headers or unverified addresses.
  if (!primary || primary.verification?.status !== 'verified') return null;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  return {userId: user.id, sessionId: session.sessionId, email: primary.emailAddress, fullName, displayName: fullName || user.username || primary.emailAddress};
}
export const getProviderUser = cache(async (): Promise<AppUser | null> => {
  const {userId,sessionId}=await auth();
  return userId && sessionId ? verifiedProvider({userId,sessionId}) : null;
});
export const getAppUser = cache(async (): Promise<AppUser | null> => {
  const [{userId,sessionId},jar]=await Promise.all([auth(),cookies()]);
  const token=jar.get(browserCookie)?.value;
  if(!userId||!sessionId||!token)return null;
  const identity={userId,sessionId};
  // Both checks must pass for the same session before reading any private account data.
  const [user,allowed]=await Promise.all([verifiedProvider(identity),browserMatches(token,identity)]);
  return allowed ? user : null;
});
export function isAdministrator(user: AppUser | null) {
  return !!user && !!process.env.ADMIN_EMAIL && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();
}
