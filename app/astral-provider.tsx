import { ClerkProvider } from '@clerk/nextjs';
import { trTR } from '@clerk/localizations';

// Only the authentication routes need Clerk's form components.
export default function AstralProvider({children, headless = false}: {
  children: React.ReactNode;
  headless?: boolean;
}) {
  return <ClerkProvider dynamic prefetchUI={headless ? false : undefined}
    proxyUrl="/__clerk" experimental={{persistClient:false}}
    localization={{...trTR,signIn:{...trTR.signIn,start:{...trTR.signIn?.start,subtitle:'Astral’e devam etmek için'}},signUp:{...trTR.signUp,start:{...trTR.signUp?.start,subtitle:'Astral’de hesabını oluştur'}}}}
    signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/auth/complete" signUpFallbackRedirectUrl="/auth/complete"
    appearance={{variables:{colorPrimary:'#f4f4f1',colorPrimaryForeground:'#111111',colorBackground:'#171717',colorForeground:'#f4f4f1',colorMutedForeground:'#aaaaaa',colorInput:'#222222',colorInputForeground:'#f4f4f1',borderRadius:'0px',fontFamily:'DM Sans, sans-serif'},elements:{card:{border:'1px solid #444'},footer:{background:'#171717'}}}}>{children}</ClerkProvider>;
}
