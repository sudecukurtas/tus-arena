-- TUS Arena — Supabase şeması
-- Supabase panelinde: SQL Editor → bu dosyanın tamamını yapıştır → Run.
-- Tekrar çalıştırmak güvenlidir (if not exists / or replace).

-- ---------------------------------------------------------------------------
-- 1) Profiller: yorumlarda görünen ad
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Dr. Aday' check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles readable by signed-in users" on public.profiles;
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Kayıt olunca profil otomatik açılır (ad, kayıt sırasında gönderilen metadata'dan).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data->>'display_name', 40), ''), 'Dr. Aday'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2) Senkron: kullanıcının tüm ilerlemesi tek JSON olarak
-- ---------------------------------------------------------------------------
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  client_updated_at bigint not null, -- cihazdaki son değişiklik (ms) — hangisi yeni karşılaştırması
  updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;

drop policy if exists "own progress" on public.user_progress;
create policy "own progress" on public.user_progress
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3) Soru istatistiği: "bu soruyu doğru yapanların oranı"
--    Her kullanıcının bir soruya İLK cevabı sayılır (tekrar çözmek oranı şişirmez).
-- ---------------------------------------------------------------------------
create table if not exists public.question_first_answers (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null check (char_length(question_id) <= 40),
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
alter table public.question_first_answers enable row level security;
-- Doğrudan erişim yok; yalnızca aşağıdaki fonksiyonlarla.

create table if not exists public.question_stats (
  question_id text primary key,
  attempts integer not null default 0,
  correct integer not null default 0
);
alter table public.question_stats enable row level security;
drop policy if exists "question stats public read" on public.question_stats;
create policy "question stats public read" on public.question_stats
  for select to anon, authenticated using (true);

create or replace function public.record_answer(p_question_id text, p_correct boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into question_first_answers (user_id, question_id, is_correct)
  values (auth.uid(), p_question_id, p_correct)
  on conflict do nothing;
  if found then
    insert into question_stats (question_id, attempts, correct)
    values (p_question_id, 1, case when p_correct then 1 else 0 end)
    on conflict (question_id) do update
      set attempts = question_stats.attempts + 1,
          correct = question_stats.correct + excluded.correct;
  end if;
end $$;
revoke all on function public.record_answer(text, boolean) from public, anon;
grant execute on function public.record_answer(text, boolean) to authenticated;

-- Toplu sürüm (deneme sonuçları için): p_items = [{"q": "far-01", "c": true}, ...] (en fazla 200)
create or replace function public.record_answers(p_items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare it jsonb;
begin
  if auth.uid() is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 then return; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    perform record_answer(left(it->>'q', 40), coalesce((it->>'c')::boolean, false));
  end loop;
end $$;
revoke all on function public.record_answers(jsonb) from public, anon;
grant execute on function public.record_answers(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 4) Deneme sonuçları ve Türkiye geneli sıralama
--    Sıralama, her kullanıcının o kapsamdaki EN İYİ netine göre yapılır.
-- ---------------------------------------------------------------------------
create table if not exists public.exam_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('full', 'temel', 'klinik')),
  net numeric(6,2) not null check (net between -50 and 200),
  total_questions integer not null check (total_questions between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists exam_results_scope_net on public.exam_results (scope, net desc);
alter table public.exam_results enable row level security;

drop policy if exists "own exam results read" on public.exam_results;
create policy "own exam results read" on public.exam_results
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "own exam results insert" on public.exam_results;
create policy "own exam results insert" on public.exam_results
  for insert to authenticated with check (user_id = auth.uid());

-- Verilen net, o kapsamdaki kullanıcı en iyileri arasında kaçıncı?
create or replace function public.exam_rank(p_scope text, p_net numeric)
returns table (rank bigint, total bigint)
language sql stable security definer set search_path = public as $$
  with best as (
    select user_id, max(net) as net from exam_results where scope = p_scope group by user_id
  )
  select
    (select count(*) from best where net > p_net) + 1 as rank,
    greatest((select count(*) from best), 1) as total;
$$;
revoke all on function public.exam_rank(text, numeric) from public, anon;
grant execute on function public.exam_rank(text, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Soru altı yorumlar + şikâyet (3 farklı şikâyette yorum otomatik gizlenir)
-- ---------------------------------------------------------------------------
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  question_id text not null check (char_length(question_id) <= 40),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  body text not null check (char_length(trim(body)) between 2 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_question on public.comments (question_id, created_at);
alter table public.comments enable row level security;

drop policy if exists "visible comments read" on public.comments;
create policy "visible comments read" on public.comments
  for select to authenticated using (not hidden or user_id = auth.uid());
drop policy if exists "own comment insert" on public.comments;
create policy "own comment insert" on public.comments
  for insert to authenticated with check (user_id = auth.uid() and hidden = false);
drop policy if exists "own comment delete" on public.comments;
create policy "own comment delete" on public.comments
  for delete to authenticated using (user_id = auth.uid());

-- Yorum listesinde ad göstermek için profiles ile ilişki (PostgREST embed)
alter table public.comments drop constraint if exists comments_profile_fk;
alter table public.comments add constraint comments_profile_fk
  foreign key (user_id) references public.profiles(id) on delete cascade;

-- Yorum spamına karşı: kullanıcı başına dakikada en fazla 3 yorum
create or replace function public.comments_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from comments
      where user_id = new.user_id and created_at > now() - interval '1 minute') >= 3 then
    raise exception 'Çok hızlı yorum gönderiyorsun, biraz bekle.';
  end if;
  return new;
end $$;
drop trigger if exists comments_rate_limit on public.comments;
create trigger comments_rate_limit before insert on public.comments
  for each row execute function public.comments_rate_limit();

create table if not exists public.comment_reports (
  comment_id bigint not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_reports enable row level security;
drop policy if exists "own report insert" on public.comment_reports;
create policy "own report insert" on public.comment_reports
  for insert to authenticated with check (user_id = auth.uid());

create or replace function public.hide_reported_comment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from comment_reports where comment_id = new.comment_id) >= 3 then
    update comments set hidden = true where id = new.comment_id;
  end if;
  return new;
end $$;
drop trigger if exists hide_reported_comment on public.comment_reports;
create trigger hide_reported_comment after insert on public.comment_reports
  for each row execute function public.hide_reported_comment();

-- Soru başına görünür yorum sayısı (kartta rozet için)
create or replace function public.comment_count(p_question_id text)
returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from comments where question_id = p_question_id and not hidden;
$$;
grant execute on function public.comment_count(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6) Yapay zekâ asistanı kullanım sınırı (Edge Function yazar/okur)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
drop policy if exists "own ai usage read" on public.ai_usage;
create policy "own ai usage read" on public.ai_usage
  for select to authenticated using (user_id = auth.uid());

-- Atomik "bir hak kullan": sınır aşılmışsa false döner.
create or replace function public.consume_ai_quota(p_user uuid, p_limit integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare used integer;
begin
  insert into ai_usage (user_id, day, count) values (p_user, current_date, 1)
  on conflict (user_id, day) do update set count = ai_usage.count + 1
  returning count into used;
  if used > p_limit then
    update ai_usage set count = count - 1 where user_id = p_user and day = current_date;
    return false;
  end if;
  return true;
end $$;
revoke all on function public.consume_ai_quota(uuid, integer) from public, anon, authenticated;

-- Claude çağrısı başarısız olursa kullanılan hak iade edilir.
create or replace function public.refund_ai_quota(p_user uuid)
returns void language sql security definer set search_path = public as $$
  update ai_usage set count = greatest(count - 1, 0) where user_id = p_user and day = current_date;
$$;
revoke all on function public.refund_ai_quota(uuid) from public, anon, authenticated;
-- Bu iki fonksiyonu yalnızca service_role (Edge Function) çağırabilir.
grant execute on function public.consume_ai_quota(uuid, integer) to service_role;
grant execute on function public.refund_ai_quota(uuid) to service_role;
