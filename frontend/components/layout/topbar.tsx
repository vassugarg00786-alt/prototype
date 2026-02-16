"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useState } from "react";

import { MenuIcon, SearchIcon } from "@/components/ui/icons";
import { useUIStore } from "@/store/ui";

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handle);
  }, [value, delay]);

  return debounced;
}

type Props = {
  onMenu: () => void;
};

function TopbarBase({ onMenu }: Props) {
  const router = useRouter();
  const openAuth = useUIStore((s) => s.openAuth);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 250);

  const canSubmit = useMemo(() => debouncedQuery.trim().length > 0, [debouncedQuery]);

  const onSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }
    router.push(`/search?q=${encodeURIComponent(debouncedQuery.trim())}`);
  }, [canSubmit, debouncedQuery, router]);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    localStorage.setItem("ym-theme", next);
  }, []);

  return (
    <header className="ym-topbar">
      <button className="ym-icon-btn lg:hidden" onClick={onMenu} type="button" aria-label="Open menu">
        <MenuIcon width={20} height={20} />
      </button>

      <form className="ym-search-wrap" onSubmit={onSubmit}>
        <SearchIcon className="ym-search-icon" width={18} height={18} />
        <input
          className="ym-search-input"
          placeholder="Search songs, artists, albums"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>

      <div className="flex items-center gap-2">
        <button className="ym-chip" type="button" onClick={() => openAuth("login")}>Login</button>
        <button className="ym-chip" type="button" onClick={() => openAuth("signup")}>Signup</button>
        <button className="ym-icon-btn" type="button" onClick={toggleTheme}>Theme</button>
      </div>
    </header>
  );
}

export const Topbar = memo(TopbarBase);
