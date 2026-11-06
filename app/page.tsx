import { AccountBoundary } from './account-boundary';
import { skyFor } from '@/lib/astrology';
export const dynamic = 'force-dynamic';
export default function Home(){return <AccountBoundary initialSky={skyFor('daily')}/>}
