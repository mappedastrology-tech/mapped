-- Pin profiles.created_at to the server.
--
-- The seven-day Mapped+ trial is worked out from profiles.created_at
-- (lib/tier isTrialActive), in the browser and in the AI budget check on the
-- server. "Users can update own profile" has no WITH CHECK, and
-- profiles_lock_billing_columns pinned tier and the Stripe columns but not
-- created_at, so any signed-in Free account could PATCH its own created_at to
-- today and keep Mapped+ (Dolly, unlimited pulls, the special pulls) for free,
-- for as long as it kept doing so.
--
-- Same function as live, with created_at added: set to now() on a client
-- insert, and kept as it was on a client update. service_role and the admin
-- roles still pass straight through, so server code can still set it.

create or replace function public.profiles_lock_billing_columns()
returns trigger
language plpgsql
-- SECURITY INVOKER (the default) is deliberate: the guard reads current_user,
-- which under SECURITY DEFINER would always report the function's owner and
-- so would wave every caller through.
as $$
begin
  if current_user in ('service_role', 'supabase_admin', 'postgres') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- A fresh profile always starts unpaid, and its trial starts now,
    -- whatever the client asked for.
    new.tier := 'free';
    new.stripe_customer_id := null;
    new.stripe_subscription_id := null;
    new.subscription_status := 'none';
    new.subscription_period_end := null;
    new.subscription_interval := null;
    new.subscription_cancel_at_period_end := false;
    new.created_at := now();
    return new;
  end if;

  new.tier := old.tier;
  new.stripe_customer_id := old.stripe_customer_id;
  new.stripe_subscription_id := old.stripe_subscription_id;
  new.subscription_status := old.subscription_status;
  new.subscription_period_end := old.subscription_period_end;
  new.subscription_interval := old.subscription_interval;
  new.subscription_cancel_at_period_end := old.subscription_cancel_at_period_end;
  new.created_at := old.created_at;
  return new;
end;
$$;
