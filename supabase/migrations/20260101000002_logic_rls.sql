-- Helpers, triggers, RPCs, RLS, storage

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_u before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_businesses_u before update on public.businesses for each row execute function public.touch_updated_at();
create trigger t_washrooms_u before update on public.washrooms for each row execute function public.touch_updated_at();

-- role check that reads the DB, never the client
create or replace function public.current_role_of() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and not suspended
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'ADMIN' and not suspended from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.owns_business(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.businesses where id = b and owner_id = auth.uid())
$$;
create or replace function public.owns_washroom(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.washrooms x join public.businesses b on b.id = x.business_id
                where x.id = w and b.owner_id = auth.uid())
$$;

-- new auth user -> profile. Role is NEVER taken from client metadata except USER/BUSINESS_OWNER choice; ADMIN only via SQL.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.user_role := 'USER';
begin
  if new.raw_user_meta_data->>'account_type' = 'business' then r := 'BUSINESS_OWNER'; end if;
  insert into public.profiles(id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), r);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- block privilege escalation / self-unsuspension through profile updates
create or replace function public.guard_profile_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role; new.suspended := old.suspended; new.email := old.email;
  end if;
  return new;
end $$;
create trigger t_profile_guard before update on public.profiles for each row execute function public.guard_profile_update();

-- guard washroom fields owners/users must not set themselves
create or replace function public.guard_washroom_write() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('washpoint.internal', true),'') = '1' then return new; end if;
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'PENDING'; new.official_cleanliness := null; new.last_verified_at := null;
      new.is_demo := false; new.view_count := 0; new.review_count := 0;
      new.cleanliness_rating := null; new.maintenance_rating := null; new.water_rating := null;
      new.submitted_by := auth.uid();
      new.source := case when new.business_id is not null then 'BUSINESS' else 'COMMUNITY' end;
    else
      new.verification_status := old.verification_status; new.official_cleanliness := old.official_cleanliness;
      new.last_verified_at := old.last_verified_at; new.is_demo := old.is_demo; new.source := old.source;
      new.cleanliness_rating := old.cleanliness_rating; new.maintenance_rating := old.maintenance_rating;
      new.water_rating := old.water_rating; new.review_count := old.review_count; new.view_count := old.view_count;
      new.submitted_by := old.submitted_by; new.business_id := old.business_id;
      -- material edits send listing back to review
      if (new.latitude,new.longitude,new.name) is distinct from (old.latitude,old.longitude,old.name)
         and old.verification_status = 'VERIFIED' then new.verification_status := 'PENDING'; end if;
    end if;
  end if;
  new.last_updated_at := now();
  if tg_op = 'UPDATE' and new.availability_status is distinct from old.availability_status then
    new.availability_updated_at := now();
  end if;
  return new;
end $$;
create trigger t_washroom_guard before insert or update on public.washrooms for each row execute function public.guard_washroom_write();

create or replace function public.guard_business_write() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.verification_status := 'PENDING'; new.owner_id := auth.uid(); new.admin_notes := null;
    else new.verification_status := old.verification_status; new.owner_id := old.owner_id; new.admin_notes := old.admin_notes; end if;
  end if;
  return new;
end $$;
create trigger t_business_guard before insert or update on public.businesses for each row execute function public.guard_business_write();

-- review safety: users cannot choose moderation status
create or replace function public.guard_review_write() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.moderation_status := 'APPROVED'; new.user_id := auth.uid();
    else new.moderation_status := old.moderation_status; new.user_id := old.user_id; new.washroom_id := old.washroom_id; end if;
  end if;
  return new;
end $$;
create trigger t_review_guard before insert or update on public.reviews for each row execute function public.guard_review_write();

-- report safety
create or replace function public.guard_report_write() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.status := 'OPEN'; new.admin_notes := null; new.resolved_at := null; new.user_id := auth.uid(); end if;
  else
    if new.status in ('RESOLVED','DISMISSED') and new.resolved_at is null then new.resolved_at := now(); end if;
  end if;
  return new;
end $$;
create trigger t_report_guard before insert or update on public.reports for each row execute function public.guard_report_write();

-- ratings computed only from APPROVED reviews
create or replace function public.recalc_washroom_ratings(w uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('washpoint.internal','1',true);
  update public.washrooms set
    cleanliness_rating = (select round(avg(cleanliness_rating)::numeric,2) from public.reviews where washroom_id = w and moderation_status='APPROVED'),
    maintenance_rating = (select round(avg(maintenance_rating)::numeric,2) from public.reviews where washroom_id = w and moderation_status='APPROVED'),
    water_rating = (select round(avg(water_rating)::numeric,2) from public.reviews where washroom_id = w and moderation_status='APPROVED'),
    review_count = (select count(*) from public.reviews where washroom_id = w and moderation_status='APPROVED')
  where id = w;
  perform set_config('washpoint.internal','0',true);
end $$;
create or replace function public.reviews_after_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.recalc_washroom_ratings(coalesce(new.washroom_id, old.washroom_id));
  if tg_op = 'INSERT' then
    insert into public.user_activity(user_id, activity_type, reference_id) values (new.user_id,'REVIEW_SUBMITTED',new.id);
  end if;
  return null;
end $$;
create trigger t_reviews_after after insert or update or delete on public.reviews for each row execute function public.reviews_after_change();

create or replace function public.log_simple_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_activity(user_id, activity_type, reference_id)
  values (new.user_id, case tg_table_name when 'reports' then 'REPORT_SUBMITTED' else 'WASHROOM_SAVED' end, new.id);
  return null;
end $$;
create trigger t_reports_act after insert on public.reports for each row execute function public.log_simple_activity();
create trigger t_saved_act after insert on public.saved_washrooms for each row execute function public.log_simple_activity();

-- admin audit via trigger on key tables
create or replace function public.audit_admin_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    insert into public.admin_audit_log(admin_id, action, target_table, target_id, details)
    values (auth.uid(), tg_op, tg_table_name, coalesce(new.id, old.id),
      case when tg_op='DELETE' then to_jsonb(old) else jsonb_build_object('new', to_jsonb(new)) end);
  end if;
  return null;
end $$;
create trigger t_audit_washrooms after insert or update or delete on public.washrooms for each row execute function public.audit_admin_change();
create trigger t_audit_businesses after update or delete on public.businesses for each row execute function public.audit_admin_change();
create trigger t_audit_reviews after update or delete on public.reviews for each row execute function public.audit_admin_change();
create trigger t_audit_reports after update on public.reports for each row execute function public.audit_admin_change();
create trigger t_audit_profiles after update on public.profiles for each row execute function public.audit_admin_change();

-- view count (callable by anyone, rate is cheap, no PII)
create or replace function public.increment_view(w uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('washpoint.internal','1',true);
  update public.washrooms set view_count = view_count + 1 where id = w and verification_status = 'VERIFIED';
  perform set_config('washpoint.internal','0',true);
end $$;
grant execute on function public.increment_view(uuid) to anon, authenticated;

-- nearby (PostGIS)
create or replace function public.washrooms_nearby(lat double precision, lng double precision, radius_m integer default 10000, max_rows integer default 100)
returns table (id uuid, distance_m double precision) language sql stable security invoker set search_path = public as $$
  select w.id, st_distance(w.geog, st_setsrid(st_makepoint(lng,lat),4326)::geography) as distance_m
  from public.washrooms w
  where st_dwithin(w.geog, st_setsrid(st_makepoint(lng,lat),4326)::geography, radius_m)
  order by distance_m limit max_rows
$$;

-- along a route: p_path is a JSON array of [lat,lng] points (route geometry from the map provider)
create or replace function public.washrooms_along_route(p_path jsonb, corridor_m integer default 3000, max_rows integer default 200)
returns table (id uuid, distance_from_route_m double precision, route_fraction double precision)
language plpgsql stable security invoker set search_path = public as $$
declare line geometry;
begin
  select st_setsrid(st_makeline(array_agg(st_makepoint((e->>1)::float8,(e->>0)::float8) order by o)),4326) into line
  from jsonb_array_elements(p_path) with ordinality as t(e,o);
  if line is null then return; end if;
  return query
    select w.id,
           st_distance(w.geog, line::geography),
           st_linelocatepoint(line, w.geog::geometry)
    from public.washrooms w
    where st_dwithin(w.geog, line::geography, corridor_m)
    order by st_linelocatepoint(line, w.geog::geometry) limit max_rows;
end $$;
grant execute on function public.washrooms_nearby(double precision,double precision,integer,integer) to anon, authenticated;
grant execute on function public.washrooms_along_route(jsonb,integer,integer) to anon, authenticated;

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.washrooms enable row level security;
alter table public.washroom_facilities enable row level security;
alter table public.washroom_images enable row level security;
alter table public.reviews enable row level security;
alter table public.review_images enable row level security;
alter table public.saved_washrooms enable row level security;
alter table public.reports enable row level security;
alter table public.business_responses enable row level security;
alter table public.user_activity enable row level security;
alter table public.admin_audit_log enable row level security;

-- profiles
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_admin());
-- Public display names are exposed through a column-limited view (no email/phone):
create view public.public_profiles with (security_invoker = false) as select id, full_name, avatar_url from public.profiles;
grant select on public.public_profiles to anon, authenticated;
create policy profiles_self_update on public.profiles for update using (id = auth.uid() and not suspended) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles for update using (public.is_admin());

-- businesses
create policy biz_owner_read on public.businesses for select using (owner_id = auth.uid() or public.is_admin() or verification_status = 'VERIFIED');
create policy biz_owner_insert on public.businesses for insert with check (owner_id = auth.uid() and public.current_role_of() in ('BUSINESS_OWNER','ADMIN'));
create policy biz_owner_update on public.businesses for update using (owner_id = auth.uid() or public.is_admin());
create policy biz_admin_delete on public.businesses for delete using (public.is_admin());

-- washrooms: public sees VERIFIED (and demo VERIFIED); owners see own; submitters see own; admin all
create policy w_read on public.washrooms for select using (
  verification_status = 'VERIFIED' or public.is_admin() or submitted_by = auth.uid() or public.owns_washroom(id));
create policy w_insert on public.washrooms for insert to authenticated with check (
  public.current_role_of() is not null and (
    (business_id is null and submitted_by = auth.uid()) or
    (business_id is not null and public.owns_business(business_id)) or public.is_admin()));
create policy w_update on public.washrooms for update using (public.owns_washroom(id) or public.is_admin());
create policy w_delete on public.washrooms for delete using (public.is_admin());

-- facilities / images follow parent visibility
create policy f_read on public.washroom_facilities for select using (exists(select 1 from public.washrooms w where w.id = washroom_id));
create policy f_write on public.washroom_facilities for all using (public.owns_washroom(washroom_id) or public.is_admin())
  with check (public.owns_washroom(washroom_id) or public.is_admin() or exists(select 1 from public.washrooms w where w.id = washroom_id and w.submitted_by = auth.uid()));
create policy i_read on public.washroom_images for select using (exists(select 1 from public.washrooms w where w.id = washroom_id));
create policy i_insert on public.washroom_images for insert to authenticated with check (
  uploaded_by = auth.uid() and (public.owns_washroom(washroom_id) or public.is_admin() or exists(select 1 from public.washrooms w where w.id = washroom_id and w.submitted_by = auth.uid())));
create policy i_delete on public.washroom_images for delete using (uploaded_by = auth.uid() or public.owns_washroom(washroom_id) or public.is_admin());

-- reviews
create policy r_read on public.reviews for select using (moderation_status = 'APPROVED' or user_id = auth.uid() or public.is_admin() or public.owns_washroom(washroom_id));
create policy r_insert on public.reviews for insert to authenticated with check (
  user_id = auth.uid() and public.current_role_of() is not null
  and exists(select 1 from public.washrooms w where w.id = washroom_id and w.verification_status = 'VERIFIED'));
create policy r_update on public.reviews for update using (user_id = auth.uid() or public.is_admin());
create policy r_delete on public.reviews for delete using (user_id = auth.uid() or public.is_admin());
create policy ri_read on public.review_images for select using (exists(select 1 from public.reviews r where r.id = review_id));
create policy ri_insert on public.review_images for insert to authenticated with check (exists(select 1 from public.reviews r where r.id = review_id and r.user_id = auth.uid()));
create policy ri_delete on public.review_images for delete using (exists(select 1 from public.reviews r where r.id = review_id and (r.user_id = auth.uid() or public.is_admin())));

-- saved
create policy s_all on public.saved_washrooms for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reports
create policy rp_insert on public.reports for insert to authenticated with check (user_id = auth.uid() and public.current_role_of() is not null);
create policy rp_read on public.reports for select using (user_id = auth.uid() or public.is_admin() or (washroom_id is not null and public.owns_washroom(washroom_id)));
create policy rp_admin_update on public.reports for update using (public.is_admin());

-- business responses
create policy br_read on public.business_responses for select using (true);
create policy br_write on public.business_responses for insert to authenticated with check (
  public.owns_business(business_id) and exists(select 1 from public.reviews r where r.id = review_id and public.owns_washroom(r.washroom_id)));
create policy br_update on public.business_responses for update using (public.owns_business(business_id));
create policy br_delete on public.business_responses for delete using (public.owns_business(business_id) or public.is_admin());

-- activity & audit
create policy a_read on public.user_activity for select using (user_id = auth.uid() or public.is_admin());
create policy audit_read on public.admin_audit_log for select using (public.is_admin());

-- ============ Storage ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('washroom-images','washroom-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "wi_public_read" on storage.objects for select using (bucket_id = 'washroom-images');
create policy "wi_auth_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'washroom-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "wi_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'washroom-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

revoke execute on function public.recalc_washroom_ratings(uuid) from public, anon, authenticated;
