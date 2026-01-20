-- Create profiles table for user management
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  using (auth.uid() = id);

-- Create documents table to store uploaded documents
create table if not exists public.documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text not null,
  file_path text not null,
  file_type text not null, -- 'pdf' or 'image'
  file_size integer not null,
  raw_text text, -- Extracted text from OCR
  original_text text, -- Full text before processing
  processing_status text default 'pending', -- pending, processing, completed, failed
  error_message text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.documents enable row level security;

create policy "documents_select_own"
  on public.documents for select
  using (auth.uid() = user_id);

create policy "documents_insert_own"
  on public.documents for insert
  with check (auth.uid() = user_id);

create policy "documents_update_own"
  on public.documents for update
  using (auth.uid() = user_id);

create policy "documents_delete_own"
  on public.documents for delete
  using (auth.uid() = user_id);

-- Create document summaries table to store AI-generated summaries
create table if not exists public.document_summaries (
  id uuid default gen_random_uuid() primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  summary text not null,
  key_takeaways jsonb, -- Array of key points
  section_summaries jsonb, -- Object with section names and their summaries
  language text default 'en',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.document_summaries enable row level security;

create policy "summaries_select_own"
  on public.document_summaries for select
  using (auth.uid() = user_id);

create policy "summaries_insert_own"
  on public.document_summaries for insert
  with check (auth.uid() = user_id);

create policy "summaries_update_own"
  on public.document_summaries for update
  using (auth.uid() = user_id);

create policy "summaries_delete_own"
  on public.document_summaries for delete
  using (auth.uid() = user_id);

-- Create QA interactions table to store Q&A history
create table if not exists public.qa_interactions (
  id uuid default gen_random_uuid() primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question text not null,
  answer text not null,
  context_used text, -- Relevant document sections used to answer
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.qa_interactions enable row level security;

create policy "qa_select_own"
  on public.qa_interactions for select
  using (auth.uid() = user_id);

create policy "qa_insert_own"
  on public.qa_interactions for insert
  with check (auth.uid() = user_id);

create policy "qa_delete_own"
  on public.qa_interactions for delete
  using (auth.uid() = user_id);

-- Create trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'User')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
