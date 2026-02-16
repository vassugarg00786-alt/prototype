"use client";

import { useEffect, useState } from "react";

import { AuthModal } from "@/components/auth/auth-modal";
import { PlayerBar } from "@/components/layout/player-bar";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { QueuePanel } from "@/components/queue/queue-panel";
import { usePlayerStore } from "@/store/player";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const queuePanelOpen = usePlayerStore((s) => s.queuePanelOpen);

  useEffect(() => {
    const theme = localStorage.getItem("ym-theme") || "dark";
    document.documentElement.dataset.theme = theme;
  }, []);

  return (
    <>
      <div className="ym-layout">
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {mobileOpen && (
          <div className="ym-mobile-overlay" onClick={() => setMobileOpen(false)}>
            <div className="ym-mobile-sidebar" onClick={(e) => e.stopPropagation()}>
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}

        {queuePanelOpen && (
          <div className="ym-mobile-overlay xl:hidden" onClick={() => usePlayerStore.getState().closeQueuePanel()}>
            <div className="ym-mobile-queue" onClick={(e) => e.stopPropagation()}>
              <QueuePanel floating />
            </div>
          </div>
        )}

        <div className="ym-main-wrap">
          <Topbar onMenu={() => setMobileOpen(true)} />
          <main className="ym-main">{children}</main>
        </div>

        <div className="hidden xl:block">
          <QueuePanel />
        </div>
      </div>

      <div className="ym-player-wrap">
        <PlayerBar />
      </div>
      <AuthModal />
    </>
  );
}
