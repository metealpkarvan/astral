import type {Profile} from './astrology';
import type {SocialSettings} from './social';
import type {Application} from '../app/producers';
export type AccountUser = {id:string; sessionId:string; name:string; email:string};
export type AccountIdentity = {user:AccountUser; admin:boolean};

// A response from a previous account/session must never populate the current screen.
export function matchesSession(account:AccountIdentity, userId:string, sessionId:string) {
  return account.user.id===userId && account.user.sessionId===sessionId;
}

export type AccountData=AccountIdentity & {
  profile:Profile|null;
  application:Application|null;
  social:SocialSettings|null;
};
