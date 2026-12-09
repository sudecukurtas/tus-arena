-- TUS Arena — güvenlik/performans sıkılaştırması (Supabase advisors önerileri)
-- 0001'den sonra çalıştırılır; tekrar çalıştırmak güvenlidir.

-- 1) Tetikleyici fonksiyonları API'den (/rest/v1/rpc) çağrılamasın.
--    Tetikleyiciler çalışırken EXECUTE yetkisi aranmaz, bu yüzden davranış değişmez.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.comments_rate_limit() from public, anon, authenticated;
revoke all on function public.hide_reported_comment() from public, anon, authenticated;

-- 2) Yorum sayısı yalnızca giriş yapmış kullanıcılara (yorumları da yalnızca onlar görüyor).
revoke all on function public.comment_count(text) from public, anon;
grant execute on function public.comment_count(text) to authenticated;

-- 3) RLS kurallarında auth.uid() her satır için değil, sorgu başına bir kez hesaplansın.
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own progress" on public.user_progress;
create policy "own progress" on public.user_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "own exam results read" on public.exam_results;
create policy "own exam results read" on public.exam_results
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own exam results insert" on public.exam_results;
create policy "own exam results insert" on public.exam_results
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "visible comments read" on public.comments;
create policy "visible comments read" on public.comments
  for select to authenticated using (not hidden or user_id = (select auth.uid()));
drop policy if exists "own comment insert" on public.comments;
create policy "own comment insert" on public.comments
  for insert to authenticated with check (user_id = (select auth.uid()) and hidden = false);
drop policy if exists "own comment delete" on public.comments;
create policy "own comment delete" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own report insert" on public.comment_reports;
create policy "own report insert" on public.comment_reports
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "own ai usage read" on public.ai_usage;
create policy "own ai usage read" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));
