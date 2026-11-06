export const views=['friends','community','you','discover','astrology','chart','world','tarot','experts','profile','producer','admin'] as const;
export type View=typeof views[number];
export function navigationFromHash(hash:string):{view:View;youTab:'chart'|'settings'}{
 const value=hash.replace(/^#/,'');
 if(value==='profile')return {view:'you',youTab:'settings'};
 if(value==='experts')return {view:'community',youTab:'chart'};
 return {view:views.includes(value as View)?value as View:'discover',youTab:'chart'};
}
