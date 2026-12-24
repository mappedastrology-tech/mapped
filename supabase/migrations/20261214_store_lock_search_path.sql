-- Pin the search_path of the store-columns lock trigger.
--
-- Supabase's security advisor flags public.profiles_lock_store_columns
-- (added in 20261118_store_purchases.sql) for a role-mutable search_path.
-- The function only reads current_user and the NEW/OLD rows, so an empty
-- search_path changes nothing about what it does; it just stops a caller's
-- search_path from deciding which objects it resolves.
alter function public.profiles_lock_store_columns() set search_path = '';
