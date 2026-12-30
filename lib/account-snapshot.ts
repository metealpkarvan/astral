import { getAppUser, isAdministrator, type AppUser } from '@/app/auth';
import type { AccountData } from './account';
import { database } from './db';

// Called only after both provider identity and the browser grant have been checked.
// Never put this result in a shared cache or persist it on the client.
export async function accountSnapshot(user: AppUser, admin: boolean): Promise<AccountData> {
  const row = await database().prepare(`
    SELECT (SELECT data FROM profiles WHERE user_id=?) AS data,
           (SELECT row_to_json(a) FROM applications a WHERE user_id=? LIMIT 1) AS application,
           (SELECT json_build_object('handle', handle, 'displayName', display_name,
              'bio', bio, 'discoverable', discoverable::boolean, 'shareChart', share_chart::boolean)
            FROM social_profiles WHERE user_id=?) AS social
  `).bind(user.userId, user.userId, user.userId).first<
    Pick<AccountData, 'application' | 'social'> & {data: string | null}
  >();
  if (!row) throw new Error('Hesap yüklenemedi.');
  return {
    user: {
      id: user.userId, sessionId: user.sessionId,
      name: user.fullName || user.displayName, email: user.email,
    },
    profile: row.data ? JSON.parse(row.data) : null,
    application: row.application,
    social: row.social,
    admin,
  };
}

export async function loadAccount() {
  const user = await getAppUser();
  return user ? accountSnapshot(user, isAdministrator(user)) : null;
}
