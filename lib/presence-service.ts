import { database } from './db';
import { onlineWindowMs, type PresenceSnapshot } from './presence';

// Only the verified session can write its own timestamp. No visit log is retained.
export async function savePresenceVisibility(uid: string, visible: boolean) {
  return database()
    .prepare(
      `
  INSERT INTO friend_presence AS p(user_id,visible,last_seen_at)
  SELECT user_id,?::boolean,CASE WHEN ? THEN statement_timestamp() ELSE NULL END
  FROM social_profiles WHERE user_id=?
  ON CONFLICT(user_id) DO UPDATE
    SET visible=EXCLUDED.visible,last_seen_at=EXCLUDED.last_seen_at
  RETURNING visible
 `,
    )
    .bind(visible, visible, uid)
    .first<{ visible: boolean }>();
}

export async function presencePulse(uid: string, watch: boolean) {
  // A hidden profile cannot be re-enabled by another tab's in-flight heartbeat.
  // The data-modifying CTE writes only the caller. The read uses the same statement's
  // snapshot, and shares only the opaque friendship id and minute-resolution time.
  const result = await database()
    .prepare(
      `
  WITH pulse AS (
   INSERT INTO friend_presence AS p(user_id,last_seen_at)
   SELECT user_id,statement_timestamp() FROM social_profiles WHERE user_id=?
   ON CONFLICT(user_id) DO UPDATE SET last_seen_at=EXCLUDED.last_seen_at
    WHERE p.visible AND (p.last_seen_at IS NULL OR p.last_seen_at < EXCLUDED.last_seen_at - interval '8 seconds')
  )
  SELECT COALESCE(me.visible,true) AS visible,
   floor(extract(epoch FROM statement_timestamp())*1000)::float8 AS now,
   CASE WHEN ? THEN COALESCE((
    SELECT json_agg(json_build_object('id',f.id,
      'online',p.last_seen_at > statement_timestamp() - (?::int * interval '1 millisecond'),
      'lastSeen',extract(epoch FROM date_trunc('minute',p.last_seen_at))*1000))
    FROM friendships f JOIN friend_presence p
      ON p.user_id=CASE WHEN f.requester_id=s.user_id THEN f.addressee_id ELSE f.requester_id END
    WHERE f.status='accepted' AND (f.requester_id=s.user_id OR f.addressee_id=s.user_id)
      AND p.visible AND p.last_seen_at IS NOT NULL
   ),'[]'::json) ELSE '[]'::json END AS friends
   FROM social_profiles s LEFT JOIN friend_presence me ON me.user_id=s.user_id
   WHERE s.user_id=?
 `,
    )
    .bind(uid, watch, onlineWindowMs, uid)
    .first<PresenceSnapshot>();
  return result;
}
