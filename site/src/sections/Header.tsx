import { Download, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const toggleTheme = () => {
    const root = document.documentElement;
    root.dataset.theme = getComputedStyle(root).colorScheme === "dark" ? "light" : "dark";
  };

  useEffect(() => {
    if (!menuOpen) return;

    // Any link, an outside click, or Escape dismisses the compact navigation.
    const close = (event: MouseEvent) => {
      if (menu.current && !event.composedPath().includes(menu.current)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menu.current?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="top">
      <p className="wordmark">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        Hush Mono
      </p>
      <button
        type="button"
        className="icon-button menu"
        aria-label="Menu"
        aria-expanded={menuOpen}
        aria-controls="links"
        ref={menu}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>
      <nav id="links" aria-label="On this page" data-open={menuOpen}>
        <a href="#how">How it works</a>
        <a href="#use">Install</a>
        <a href="#limits">Limitations</a>
      </nav>
      <button
        type="button"
        className="icon-button theme"
        onClick={toggleTheme}
        aria-label="Toggle color scheme"
        title="Toggle color scheme"
      >
        <Moon />
        <Sun />
      </button>
      <a className="button download" href="/download/hush-mono.zip" download>
        <Download size={17} /> Download<span> font</span>
      </a>
    </header>
  );
}
