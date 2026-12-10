create schema if not exists matchfeed_private;
revoke all on schema matchfeed_private from public, anon, authenticated;
create table matchfeed_private.rooms (
  id uuid primary key default gen_random_uuid(),
  secret uuid not null default gen_random_uuid(),
  state jsonb not null,
  rev integer not null default 0
);
alter table matchfeed_private.rooms enable row level security;

create function public.mf_create(initial_state jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r matchfeed_private.rooms;
begin
  if initial_state is null or length(initial_state::text)>8000 or coalesce(length(trim(initial_state->>'name')),0) not between 1 and 60 then
    raise exception 'Invalid tournament name or settings.';
  end if;
  insert into matchfeed_private.rooms(state) values (
    initial_state || '{"teams":[],"matches":[],"pools":[],"phase":"Registration"}'::jsonb
  ) returning * into r;
  return jsonb_build_object('id',r.id,'key',r.secret);
end $$;

create function public.mf_read(room_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  select state || jsonb_build_object('rev',rev) into result from matchfeed_private.rooms where id=room_id;
  if not found then raise exception 'Tournament not found. Check the invite link.'; end if;
  return result;
end $$;

create function public.mf_join(room_id uuid, team_name text, player_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r matchfeed_private.rooms; teams jsonb;
begin
  select * into r from matchfeed_private.rooms where id=room_id for update;
  if not found then raise exception 'Tournament not found.'; end if;
  if r.state->>'phase' <> 'Registration' then raise exception 'Registration is closed.'; end if;
  if coalesce(length(trim(team_name)),0) not between 1 and 60 or coalesce(length(trim(player_name)),0) not between 1 and 60 then raise exception 'Enter a player and team name between 1 and 60 characters.'; end if;
  teams := r.state->'teams';
  if jsonb_array_length(teams)>=64 then raise exception 'Tournament is full.'; end if;
  if exists(select 1 from jsonb_array_elements(teams) t where lower(t->>'team')=lower(trim(team_name))) then raise exception 'This team name is already registered.'; end if;
  teams := teams || jsonb_build_array(jsonb_build_object('id',jsonb_array_length(teams)+1,'team',trim(team_name),'player',trim(player_name)));
  update matchfeed_private.rooms set state=jsonb_set(state,'{teams}',teams),rev=rev+1 where id=room_id returning * into r;
  return r.state || jsonb_build_object('rev',r.rev);
end $$;

create function public.mf_save(room_id uuid, host_key uuid, expected_rev integer, next_state jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r matchfeed_private.rooms;
begin
  if next_state is null or octet_length(next_state::text)>3000000 then raise exception 'Invalid tournament data.'; end if;
  update matchfeed_private.rooms set state=next_state,rev=rev+1 where id=room_id and secret=host_key and rev=expected_rev returning * into r;
  if not found then raise exception 'Host access required or tournament updated. Refresh and try again.'; end if;
  return r.state || jsonb_build_object('rev',r.rev);
end $$;

revoke all on function public.mf_create(jsonb), public.mf_read(uuid), public.mf_join(uuid,text,text), public.mf_save(uuid,uuid,integer,jsonb) from public;
grant execute on function public.mf_create(jsonb), public.mf_read(uuid), public.mf_join(uuid,text,text), public.mf_save(uuid,uuid,integer,jsonb) to anon, authenticated;
