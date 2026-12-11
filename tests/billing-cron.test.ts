import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("instalador de cron: não agenda sozinho, restringe acesso e não grava segredo no comando", async () => {
  const db = new PGlite();
  try {
    // Managed extensions are unavailable locally. Stub only their interfaces;
    // the actual installer functions, grants and job command are tested below.
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema vault; create schema cron;
      create table vault.secrets(id uuid primary key, name text unique, secret text);
      create function vault.create_secret(value text,label text,description text) returns uuid language sql as $$
        insert into vault.secrets values ('00000000-0000-0000-0000-000000000001',label,value) returning id;
      $$;
      create function vault.update_secret(ref uuid,value text) returns void language sql as $$
        update vault.secrets set secret=value where id=ref;
      $$;
      create table cron.job(jobid bigint generated always as identity primary key,jobname text unique,schedule text,command text,active boolean default true);
      create table cron.job_run_details(jobid bigint,status text,start_time timestamptz);
      create function cron.schedule(label text,timing text,sql_command text) returns bigint language sql as $$
        insert into cron.job(jobname,schedule,command) values(label,timing,sql_command)
        on conflict(jobname) do update set schedule=excluded.schedule,command=excluded.command returning jobid;
      $$;
    `);
    const sql = await readFile(
      new URL("../supabase/operations/billing_cron.sql", import.meta.url),
      "utf8",
    );
    await db.exec(sql.replace(/^create extension[^\n]*$/gm, ""));
    const status = async () =>
      (
        await db.query<{ state: any }>(
          "select public.billing_cron_status() as state",
        )
      ).rows[0].state;
    assert.equal((await status()).configured, false);
    for (const role of ["anon", "authenticated"]) {
      const permission = await db.query<{ allowed: boolean }>(
        "select has_function_privilege($1,'public.configure_billing_cron(text)','EXECUTE') as allowed",
        [role],
      );
      assert.equal(permission.rows[0].allowed, false);
    }
    await assert.rejects(
      db.query("select public.configure_billing_cron($1)", ["short"]),
    );
    const secret = "test-only-secret-" + "a".repeat(32);
    await db.query("select public.configure_billing_cron($1)", [secret]);
    await db.query("select public.configure_billing_cron($1)", [secret]);
    assert.equal((await status()).configured, true);
    const jobs = await db.query<{ command: string }>(
      "select command from cron.job",
    );
    assert.equal(jobs.rows.length, 1);
    assert.ok(!jobs.rows[0].command.includes(secret));
    assert.ok(jobs.rows[0].command.includes("vault.decrypted_secrets"));
    assert.ok(
      jobs.rows[0].command.includes(
        "https://innexavitrine.vercel.app/api/reconcile-billing",
      ),
    );
  } finally {
    await db.close();
  }
});
