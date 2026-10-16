import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
async function run() {
  await client.connect();
  const { rows } = await client.query("SELECT status, COUNT(*)::int AS n FROM leads GROUP BY status ORDER BY status");
  console.log('Distinct status em leads:');
  console.table(rows);
  const { rows: ch } = await client.query("SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'leads'::regclass AND contype = 'c'");
  console.log('Check constraints em leads:');
  console.table(ch);
  await client.end();
}
run().catch(e => { console.error(e.message); process.exit(1); });