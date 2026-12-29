import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

test("developer training jobs migration enforces RLS, providers, statuses, and hashed tokens", () => {
  const migration = readFileSync(
    join(process.cwd(), "supabase", "migrations", "20261229000000_add_developer_training_jobs.sql"),
    "utf8",
  );

  assert.match(migration, /create table if not exists public\.developer_training_jobs/i);
  assert.match(migration, /alter table public\.developer_training_jobs enable row level security/i);
  assert.match(migration, /provider in \('aws_ec2', 'google_colab'\)/i);
  assert.match(migration, /callback_token_hash text not null/i);
  assert.match(migration, /callback_token_expires_at timestamptz not null/i);
  assert.doesNotMatch(migration, /\bcallback_token text\b/i);
  assert.match(migration, /progress_percent integer not null default 0 check \(progress_percent between 0 and 100\)/i);
  assert.match(migration, /developer_training_jobs_owner_created_idx/i);
  assert.match(migration, /developer_training_jobs_status_updated_idx/i);

  for (const status of [
    "queued",
    "preparing",
    "downloading_dataset",
    "training",
    "evaluating",
    "packaging",
    "uploading_results",
    "completed",
    "failed",
    "cancelled",
  ]) {
    assert.match(migration, new RegExp(`'${status}'`), `missing status check: ${status}`);
  }
});
