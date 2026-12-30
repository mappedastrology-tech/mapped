"use client";

/**
 * Tabs Layout
 *
 * This wraps all the main tab pages (Home, You, Connections, Tarot, Dolly)
 * with the TopBar and BottomNav. Pages outside this group (like the
 * landing page, chart creation flow, and account settings) won't
 * have the nav bars.
 *
 * The (tabs) folder name uses Next.js "route groups" — the parentheses
 * mean it organizes files without affecting the URL. So /home, /you, etc.
 * work directly.
 */

import SupportCard from "@/components/SupportCard";
import { useNewDayReload } from "@/lib/useNewDayReload";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import SideNav from "@/components/SideNav";
import AppTour from "@/components/AppTour";
import BugReportButton from "@/components/BugReportButton";
import { BirthTimeProvider } from "@/components/BirthTimeProvider";
import { supabase } from "@/lib/supabase";
import { ensureAccountIsolation } from "@/lib/accountIsolation";
import { isInstalledApp } from "@/lib/isNativeApp";
import { signedOutHref } from "@/lib/returnPath";
import { useIsDesktop, useLayoutKnown } from "@/lib/useIsDesktop";
import { tabsGatePassed, tabsGatePassedFor, markTabsGatePassed, resetSessionGate } from "@/lib/sessionGate";
import dynamic from "next/dynamic";
// The laptop screens load only on a laptop. Imported directly, every phone
// downloaded all thirteen of them (about 2 MB of code) before any page showed.
const WebToday = dynamic(() => import("@/components/web/WebToday"), { ssr: false });
const WebAlmanac = dynamic(() => import("@/components/web/WebAlmanac"), { ssr: false });
const WebTarot = dynamic(() => import("@/components/web/WebTarot"), { ssr: false });
const WebJournal = dynamic(() => import("@/components/web/WebJournal"), { ssr: false });
const WebMaps = dynamic(() => import("@/components/web/WebMaps"), { ssr: false });
const WebDolly = dynamic(() => import("@/components/web/WebDolly"), { ssr: false });
const WebLibrary = dynamic(() => import("@/components/web/WebLibrary"), { ssr: false });
const WebNumerology = dynamic(() => import("@/components/web/WebNumerology"), { ssr: false });
const WebChart = dynamic(() => import("@/components/web/WebChart"), { ssr: false });
const WebHumanDesign = dynamic(() => import("@/components/web/WebHumanDesign"), { ssr: false });
const WebPalmistry = dynamic(() => import("@/components/web/WebPalmistry"), { ssr: false });
const WebRitual = dynamic(() => import("@/components/web/WebRitual"), { ssr: false });
const WebProfile = dynamic(() => import("@/components/web/WebProfile"), { ssr: false });

// Routes (inside this group) with a desktop "web" experience
// (design_handoff_mapped_web). On lg+ these render the web page and the mobile
// chrome is hidden; on phones the mobile app shows. /library lives outside
// (tabs) and wires its own desktop branch via DesktopWebRoute.
const WEB_PAGES: Record<string, React.ComponentType> = {
  "/home": WebToday,
  "/almanac": WebAlmanac,
  "/tarot": WebTarot,
  "/journal": WebJournal,
  "/maps": WebMaps,
  "/dolly": WebDolly,
  "/library": WebLibrary,
  // "Fill-in" routes: the shared web shell wrapping each page's real content.
  "/numerology": WebNumerology,
  "/you": WebChart,
  "/human-design": WebHumanDesign,
  "/palmistry": WebPalmistry,
  "/learn": WebRitual,
  "/profile": WebProfile,
};

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const WebPage = WEB_PAGES[pathname];
  const [showTour, setShowTour] = useState(false);
  // Already checked in this tab (a move back from /account, /library, …):
  // start on the page instead of the spinner; the check below still runs.
  const [ready, setReady] = useState(() => tabsGatePassed());
  // Desktop web pages replace the mobile app entirely on lg+. We resolve the
  // breakpoint after mount (during the auth spinner) so the mobile page is
  // never mounted on desktop — its onboarding/chart redirects must not fire
  // underneath the web layout.
  // (NEXT_PUBLIC_FORCE_MOBILE=1 forces the mobile layout everywhere — see useIsDesktop.)
  const isDesktop = useIsDesktop();
  const showWeb = !!WebPage && isDesktop;
  // On the first frame of a page load the breakpoint isn't known yet, and
  // useIsDesktop answers "phone" to match the server. When the gate has
  // already passed in this tab (a reload, or coming back from /account), that
  // frame used to draw the whole phone layout on a laptop before swapping to
  // the desktop page: the flicker Taylor saw (Dec 23 2026). Hold a plain
  // background for that one frame instead.
  const layoutKnown = useLayoutKnown();
  // Routes that manage their own scroll region instead of scrolling the page.
  const ownsScroll = pathname === "/dolly";

  const syncRan = useRef(false);

  useNewDayReload(pathname === "/home" || pathname === "/almanac");

  // Onboarding gate: redirect to /onboarding if the user hasn't completed it
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) {
        resetSessionGate();
        // Not signed in: the sign-in screen. On the website it carries the page
        // they asked for, so signing in lands them there — this used to send
        // web visitors to "/", which from the landing page looked like every
        // link was broken (see lib/returnPath).
        router.replace(isInstalledApp() ? "/welcome" : signedOutHref(pathname));
        return;
      }
      // Before anything renders for this account, make sure nothing cached on
      // this device belongs to a different one. Someone who closes the tab
      // never signs out, so sign-out cleanup alone would not catch them.
      ensureAccountIsolation(session.user.id);

      // Same account that already passed in this tab: nothing to re-ask.
      if (tabsGatePassedFor(session.user.id)) { setReady(true); return; }

      try {
        const { data: profile, error: profileErr } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", session.user.id)
          .single();
        if (!profileErr && profile && profile.onboarding_completed === false) {
          resetSessionGate();
          router.replace("/onboarding");
          return;
        }
        markTabsGatePassed(session.user.id);
      } catch {
        // Supabase unreachable — let them through rather than blocking
      }
      setReady(true);
    }).catch(() => {
      // Can't reach Supabase — let them through
      setReady(true);
    });
    // Once per mount, on purpose: the gate must not re-run on every tab change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (sessionStorage.getItem("showAppTour") === "true") {
      setShowTour(true);
    }
    // Sync completions + readings with Supabase on app startup (once)
    if (!syncRan.current) {
      syncRan.current = true;
      import("@/lib/completionSync").then((m) => m.syncAllData()).catch(() => {});
      // The free daily card changes at the person's own midnight, which the
      // server only knows from here. It used to be saved only with notifications.
      import("@/lib/notifications").then((m) => m.saveTimezone()).catch(() => {});
      // Pull/merge journal entries + custom rituals (no-ops when signed out)
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session?.user) return;
        import("@/lib/journal").then((m) => m.pullJournalEntries(session.user.id)).catch(() => {});
        import("@/lib/customRituals").then((m) => m.syncCustomRituals()).catch(() => {});
        import("@/lib/syncedSettings").then((m) => m.sendWaitingSettings(session.user.id)).catch(() => {});
      }).catch(() => {});
      // Initialize push notifications if already permitted
      import("@/lib/notifications").then((m) => m.initPushNotifications()).catch(() => {});
    }
  }, []);

  const handleTourComplete = useCallback(() => {
    setShowTour(false);
  }, []);

  if (ready && WebPage && !layoutKnown) {
    return <div className="h-dvh bg-background" aria-hidden="true" />;
  }

  // Show a loading spinner while checking onboarding status
  if (!ready) {
    return (
      <div className="flex-1 flex items-center justify-center h-dvh bg-background">
        <div className="w-6 h-6 border-2 border-brass/30 border-t-brass rounded-full animate-spin" role="status" aria-label="Loading" />
      </div>
    );
  }

  return (
    <BirthTimeProvider>
      {/* Desktop web pages take over the whole viewport with their own
          top-nav shell. Otherwise: mobile TopBar + scrolling content +
          BottomNav (column), with a left SideNav rail on lg+. */}
      {showWeb ? (
        <div className="h-dvh overflow-y-auto overscroll-contain">
          <WebPage />
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row h-dvh">
          <SideNav />
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Chat owns its own scrolling: the thread scrolls inside a fixed
                frame while the header and composer stay put. Leaving it in
                the page scroller would mean two nested scrollers and a
                composer that slides away mid-conversation. */}
            {ownsScroll ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <TopBar />
                <div className="flex-1 min-h-0 flex flex-col">
                  {children}
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                <TopBar />
                {/* Bottom padding clears the floating bug-report button,
                    so the last line of every page can scroll out from under it. */}
                <div className="pb-24 lg:pb-20">
                  {children}
                </div>
              </div>
            )}
            <BottomNav />
          </div>
        </div>
      )}
      <BugReportButton liftAboveComposer={ownsScroll} />
      <SupportCard />
      {showTour && <AppTour onComplete={handleTourComplete} />}
    </BirthTimeProvider>
  );
}
