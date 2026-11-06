export type AccountUser = {id:string; sessionId:string; name:string; email:string};
export type AccountIdentity = {user:AccountUser; admin:boolean};

// A response from a previous account/session must never populate the current screen.
export function matchesSession(account:AccountIdentity, userId:string, sessionId:string) {
  return account.user.id===userId && account.user.sessionId===sessionId;
}
