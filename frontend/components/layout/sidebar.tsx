"use client";

import { usePathname } from "next/navigation";
import { memo } from "react";
import Link from "next/link";

import { HomeIcon, LibraryIcon, PlaylistIcon, SearchIcon } from "@/components/ui/icons";

const LINKS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/library", label: "Library", Icon: LibraryIcon },
  { href: "/playlists", label: "Playlists", Icon: PlaylistIcon },
];

type Props = {
  compact?: boolean;
  onNavigate?: () => void;
};

function SidebarBase({ compact = false, onNavigate }: Props) {
  const pathname = usePathname();

  return (
    <aside className={`ym-sidebar ${compact ? "ym-sidebar-compact" : ""}`}>
      <div className="ym-brand">Vibe Music</div>
      <nav className="space-y-1">
        {LINKS.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`ym-nav-link ${active ? "ym-nav-link-active" : ""}`}
              onClick={onNavigate}
            >
              <span className="ym-nav-icon"><Icon width={20} height={20} /></span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export const Sidebar = memo(SidebarBase);
