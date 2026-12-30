import { cookies } from 'next/headers';
import { browserCookie } from '@/lib/browser-auth';
import { publicSky } from '@/lib/public-sky';
import { loadAccount } from '@/lib/account-snapshot';
import AstralProvider from './astral-provider';
import { AccountBoundary } from './account-boundary';

export const dynamic = 'force-dynamic';

export default async function Home() {
  // The cookie is a hint to start work, never proof of identity. Stream the
  // shell while Clerk and the browser grant are verified on the server.
  const returning = (await cookies()).has(browserCookie);
  const initialAccount = returning ? loadAccount().catch(() => null) : undefined;
  return <AstralProvider headless>
    <AccountBoundary initialSky={publicSky('daily')} initialAccount={initialAccount}/>
  </AstralProvider>;
}
