/**
 * DELETE /api/account/delete
 *
 * Deletes a user's account: cancels any billing, removes their data, then
 * deletes their Supabase auth account.
 *
 * Requires the Supabase service role key (server-side only) to delete auth
 * users — the anon key can't do that.
 *
 * The user must be authenticated (we verify via their JWT).
 *
 * ORDER MATTERS. Billing is cancelled FIRST, while the profile still holds the
 * Stripe ids. Deleting the profile first would strand the subscription: Stripe
 * would keep charging a card every month for an account that no longer exists,
 * the person would have no way to reach the billing portal to stop it, and the
 * renewal webhooks would silently do nothing because they look the customer up
 * by a profile row that has been deleted. That is a chargeback and a support
 * nightmare, and it is invisible from inside the app.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { findSubscriptions } from "@/lib/stripeCustomer";
import { deleteRevenueCatSubscriber } from "@/lib/storeEntitlements";

import { withCors, corsPreflight } from "@/lib/cors";
export const runtime = "nodejs";

async function handleDELETE(request: NextRequest) {
  try {
    // Get the user's auth token from the request
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];

    // Create a client with the user's token to verify identity
    const supabaseUser = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    // Create admin client with service role key to delete data and auth user
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      console.error("SUPABASE_SERVICE_ROLE_KEY not configured");
      return NextResponse.json(
        { error: "Account deletion is not configured. Please contact support." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    );

    // ── 1. Stop the money ────────────────────────────────────────────────
    // Read the billing ids before anything is deleted.
    const { data: billing, error: billingError } = await supabaseAdmin
      .from("profiles")
      .select("stripe_subscription_id, stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();

    /**
     * Every live plan Stripe holds for them, not only the one on file. The id
     * on file is written by a webhook; when that got lost, the account was
     * deleted and the card went on being charged every month.
     */
    try {
      if (billingError) throw new Error(`profile read failed: ${billingError.message}`);
      const { all } = await findSubscriptions({ id: user.id, email: user.email, customerId: billing?.stripe_customer_id });
      for (const sub of all) {
        if (sub.status === "canceled" || sub.status === "incomplete_expired") continue;
        // Cancelled outright rather than at period end: the account is being
        // deleted, so there is nothing left to keep paying for.
        await stripe.subscriptions.cancel(sub.id).catch((err) => {
          // Already gone is the state we wanted.
          if ((err as { code?: string })?.code !== "resource_missing") throw err;
        });
      }
    } catch (err) {
      console.error("Failed to cancel subscription before deletion:", err);
      // Someone who has never bought anything can still leave while Stripe is
      // unreachable. Anyone else is kept, because deleting the account would
      // strand a live subscription with no way to reach it.
      if (billingError || billing?.stripe_customer_id || billing?.stripe_subscription_id) {
        return NextResponse.json(
          {
            error:
              "We couldn't cancel your subscription just now, so we've left your account alone rather than risk billing you for an account you can't reach. Please try again in a minute.",
          },
          { status: 502 },
        );
      }
    }

    // Store purchases: Apple and Google keep the subscription itself (only
    // its owner can cancel it, which the confirmation dialog says), but the
    // RevenueCat customer record is ours to remove. Non-fatal: a stale record
    // keyed by a deleted id grants nothing to anyone.
    try {
      await deleteRevenueCatSubscriber(user.id);
    } catch (err) {
      console.error("Failed to delete RevenueCat customer:", err);
    }

    // ── 2. Scrub what does not cascade ───────────────────────────────────
    // bug_reports keeps its user_id ON DELETE SET NULL so the report survives
    // its author, which is useful — but the row also carries their email
    // address and a screenshot that may show their chart or journal. Those are
    // personal data and have to go, even though the report itself stays.
    const { data: reports } = await supabaseAdmin
      .from("bug_reports")
      .select("id, screenshot_path")
      .eq("user_id", user.id);

    const shots = (reports ?? [])
      .map((r) => r.screenshot_path)
      .filter((p): p is string => typeof p === "string" && p.length > 0);

    if (shots.length > 0) {
      try {
        await supabaseAdmin.storage.from("bug-screenshots").remove(shots);
      } catch (err) {
        // Non-fatal: the rows are still scrubbed below, and a stranded file
        // should not block someone deleting their account.
        console.error("Failed to remove bug screenshots:", err);
      }
    }

    await supabaseAdmin
      .from("bug_reports")
      .update({ user_email: null, screenshot_path: null })
      .eq("user_id", user.id);

    // The weekly email's record is keyed by address, not by account, so nothing
    // cascades to it. Deleting the account means that goes too.
    if (user.email) {
      const { error: mailError } = await supabaseAdmin
        .from("newsletter_subscribers")
        .delete()
        .eq("email", user.email.toLowerCase());
      if (mailError) console.error("Failed to remove the weekly email record:", mailError.message);
    }

    // ── 3. Delete the data ───────────────────────────────────────────────
    // Everything else user-scoped cascades from auth.users (verified against
    // the live schema: 24 of 25 user tables carry ON DELETE CASCADE; the one
    // exception is bug_reports, handled above). dolly_reports, added after
    // that check (supabase/dolly_reports_schema.sql), cascades too — 25 of 26. These three are explicit
    // because they are the ones that matter most if a cascade is ever dropped.
    await supabaseAdmin.from("journal_entries").delete().eq("user_id", user.id);
    await supabaseAdmin.from("charts").delete().eq("user_id", user.id);
    await supabaseAdmin.from("profiles").delete().eq("id", user.id);

    // Delete the auth user
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);

    if (deleteError) {
      console.error("Failed to delete auth user:", deleteError);
      return NextResponse.json(
        { error: "Failed to delete account. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Account deletion error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

export const DELETE = withCors(handleDELETE);
export const OPTIONS = corsPreflight;
