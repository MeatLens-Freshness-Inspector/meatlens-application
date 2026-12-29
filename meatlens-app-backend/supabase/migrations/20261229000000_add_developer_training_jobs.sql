-- Cloud training jobs orchestrated via an external AWS EC2 training worker.
-- The backend service role owns this table; no client RLS policy is granted
-- because all developer access is mediated by authenticated backend routes
-- and worker callbacks are authenticated with per-job hashed bearer tokens.
create table if not exists public.developer_training_jobs (
  job_id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  run_id text not null unique,
  status text not null check (
    status in (
      'queued',
      'preparing',
      'downloading_dataset',
      'training',
      'evaluating',
      'packaging',
      'uploading_results',
      'completed',
      'failed',
      'cancelled'
    )
  ),
  provider text not null default 'aws_ec2' check (provider in ('aws_ec2', 'google_colab')),
  instance_type text not null,
  model_family text not null,
  model_variant text not null,
  model_version text not null,
  dataset_name text not null,
  dataset_export_id uuid null,
  dataset_filters jsonb not null default '{}'::jsonb,
  dataset_record_count integer null check (dataset_record_count is null or dataset_record_count >= 0),
  hyperparameters jsonb not null default '{}'::jsonb,
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  stage text not null default 'queued',
  current_epoch integer not null default 0 check (current_epoch >= 0),
  total_epochs integer not null check (total_epochs >= 1),
  metrics jsonb null,
  epoch_history jsonb not null default '[]'::jsonb,
  logs jsonb not null default '[]'::jsonb,
  notes text not null default '',
  ec2_instance_id text null,
  worker_job_id text null,
  callback_token_hash text not null,
  callback_token_expires_at timestamptz not null,
  result_manifest_path text null,
  result_artifact_paths jsonb not null default '[]'::jsonb,
  error_message text null,
  created_at timestamptz not null default now(),
  started_at timestamptz null,
  completed_at timestamptz null,
  updated_at timestamptz not null default now()
);

create index if not exists developer_training_jobs_owner_created_idx
  on public.developer_training_jobs (owner_id, created_at desc);

create index if not exists developer_training_jobs_status_updated_idx
  on public.developer_training_jobs (status, updated_at desc);

alter table public.developer_training_jobs enable row level security;
