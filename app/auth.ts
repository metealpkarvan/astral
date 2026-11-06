import { auth, currentUser } from '@clerk/nextjs/server';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { browserCookie,browserMatches } from '@/lib/browser-auth';
export type AppUser = {userId: string; sessionId: string; displayName: string; email: string; fullName: string | null};
export const getProviderUser = cache(async (): Promise<AppUser | null> => {
  const session = await auth();
  if (!session.userId || !session.sessionId) return null;
  const user = await currentUser();
  if (!user || user.id !== session.userId) return null;
  const primary = user.emailAddresses.find(email => email.id === user.primaryEmailAddressId);
  // Administrator access uses a verified primary email, never identity headers or unverified addresses.
  if (!primary || primary.verification?.status !== 'verified') return null;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  return {userId: user.id, sessionId: session.sessionId, email: primary.emailAddress, fullName, displayName: fullName || user.username || primary.emailAddress};
});
export const getAppUser = cache(async (): Promise<AppUser | null> => {
  const user=await getProviderUser();
  if(!user)return null;
  const jar=await cookies();
  return await browserMatches(jar.get(browserCookie)?.value,user)?user:null;
});
export function isAdministrator(user: AppUser | null) {
  return !!user && !!process.env.ADMIN_EMAIL && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();
}
