"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { profile } from "../content/library";

export function SiteNav() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <header className="border-b border-[var(--hair)] bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur-sm sticky top-0 z-20">
      <div className="mx-auto flex max-w-[780px] items-center justify-between gap-3 px-4 sm:px-5 py-4">
        <Link
          href="/"
          className="font-display text-[14.5px] sm:text-[15px] font-semibold tracking-tight text-[var(--ink)] hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
        >
          {profile.name}
        </Link>
        <nav className="flex items-center gap-3 sm:gap-5 text-[12.5px] sm:text-[13.5px] text-[var(--muted)] shrink-0">
          <Link href="/writing" className="hover:text-[var(--ink)] transition-colors whitespace-nowrap">
            Writing
          </Link>
          <Link href="/#experience" className="hover:text-[var(--ink)] transition-colors whitespace-nowrap">
            Experience
          </Link>
          <Link href="/#projects" className="hover:text-[var(--ink)] transition-colors whitespace-nowrap">
            Projects
          </Link>
          <a
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline hover:text-[var(--ink)] transition-colors whitespace-nowrap"
          >
            GitHub
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hair)] text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {dark ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </nav>
      </div>
    </header>
  );
}
