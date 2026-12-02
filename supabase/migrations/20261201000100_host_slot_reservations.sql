-- A lobby admission must honor the host's latest computer and closed slots.
create or replace function public.check_room_player_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  capacity integer;
  reservation text;
begin
  if tg_op = 'UPDATE' and new.room_id = old.room_id and new.seat = old.seat then
    return new;
  end if;
  select max_players, metadata->'hostSlots'->(new.seat::text)->>'type'
    into capacity, reservation
    from public.rooms
    where id = new.room_id
    for no key update;
  if new.seat > capacity or reservation in ('closed', 'computer') then
    raise exception 'This seat is reserved by the host.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_room_player_slot() from public;

drop trigger if exists check_room_player_slot on public.room_players;
create trigger check_room_player_slot
before insert or update of room_id, seat on public.room_players
for each row execute function public.check_room_player_slot();

-- If a guest gets the seat first, reject a conflicting host change as well.
create or replace function public.check_room_slot_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.metadata->'hostSlots' is distinct from old.metadata->'hostSlots' and exists (
    select 1 from public.room_players as player
    where player.room_id = new.id
      and new.metadata->'hostSlots'->(player.seat::text)->>'type' in ('closed', 'computer')
  ) then
    raise exception 'A player just joined that seat. Refresh the lobby.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_room_slot_settings() from public;

drop trigger if exists check_room_slot_settings on public.rooms;
create trigger check_room_slot_settings
before update of metadata on public.rooms
for each row execute function public.check_room_slot_settings();
