import React, { createContext, useContext, useState, useEffect } from "react";

const themes = ["aurora", "midnight", "ocean", "forest", "sunset"];

interface ThemeContextType {
  currentTheme: string;
  setTheme: (theme: string) => void;
  themes: string[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentTheme, setCurrentTheme] = useState(() => {
    const saved = localStorage.getItem("portfolio-theme");
    // If user previously selected a theme, respect it.
    if (saved) return saved;
    // Otherwise default to midnight for first render; an effect will
    // set the proper cycling theme index for subsequent reloads.
    return "midnight";
  });

  const setTheme = (theme: string) => {
    setCurrentTheme(theme);
    localStorage.setItem("portfolio-theme", theme);
  };

  useEffect(() => {
    document.documentElement.className = `theme-${currentTheme}`;
  }, [currentTheme]);

  // On mount: use sessionStorage to detect reloads vs fresh navigation.
  // sessionStorage persists for a tab but is cleared when the tab is closed,
  // so fresh site entries open `midnight`, while reloads (same tab)
  // advance the theme index.
  useEffect(() => {
    try {
      const idxKey = "portfolio-theme-index";
      const tabLoadedKey = "portfolio-tab-loaded";

      const isTabLoaded = sessionStorage.getItem(tabLoadedKey);

      if (isTabLoaded) {
        // Reload (or subsequent load in same tab): advance theme.
        const raw = localStorage.getItem(idxKey);
        let idx = Number.isFinite(Number(raw)) ? Number(raw) : -1;
        if (idx < 0 || isNaN(idx)) {
          idx = Math.max(0, themes.indexOf("midnight"));
        }

        const themeToApply = themes[idx] || themes[0];
        setCurrentTheme(themeToApply);
        localStorage.setItem("portfolio-theme", themeToApply);

        const nextIdx = (idx + 1) % themes.length;
        localStorage.setItem(idxKey, String(nextIdx));
      } else {
        // Fresh navigation / new tab: always show midnight and mark tab.
        const themeToApply = "midnight";
        setCurrentTheme(themeToApply);
        localStorage.setItem("portfolio-theme", themeToApply);
        sessionStorage.setItem(tabLoadedKey, "1");
        const startIdx = Math.max(0, themes.indexOf("midnight"));
        localStorage.setItem(idxKey, String((startIdx + 1) % themes.length));
      }
    } catch (e) {
      console.warn("Theme cycling failed:", e);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
}
