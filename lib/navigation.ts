export const views=['friends','community','you','discover','astrology','chart','world','reading','wrapped','tarot','experts','profile','producer','admin'] as const;
export type View=typeof views[number];

export function viewFromHash(hash: string): View | null {
 const value = hash.replace(/^#/, '');
 return views.find(view => view === value) ?? null;
}

export function navigationFromHash(hash:string):{view:View;youTab:'chart'|'settings'}{
 const value=viewFromHash(hash);
 if(value==='profile')return {view:'you',youTab:'settings'};
 if(value==='experts')return {view:'community',youTab:'chart'};
 return {view:value??'discover',youTab:'chart'};
}

export function authDestination(next: unknown): View {
 if (typeof next !== 'string' || !next.startsWith('/#')) return 'profile';
 return viewFromHash(next.slice(1)) ?? 'profile';
}
