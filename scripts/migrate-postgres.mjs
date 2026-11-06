import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
if(!process.env.DATABASE_URL_UNPOOLED) throw new Error('Migration requires the direct DATABASE_URL_UNPOOLED connection.');
const pool = new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED,max:1});
try {
  await migrate(drizzle(pool),{migrationsFolder:'./drizzle/postgres'});
  console.log('Astral Postgres migrations applied.');
} finally {await pool.end();}
