import { createContext, useContext, useState, useEffect, useCallback } from "react";

const ThemeContext = createContext({ isDark: false, toggle: () => {} });

function readSavedTheme() {
  try {
    return localStorage.getItem("fokus-theme");
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = readSavedTheme();
    if (saved === "dark" || saved === "light") return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const mode = isDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    try {
      localStorage.setItem("fokus-theme", mode);
    } catch {
      // Ignore storage failures in restricted browser modes.
    }
  }, [isDark]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => {
      if (!readSavedTheme()) setIsDark(e.matches);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const toggle = useCallback(() => setIsDark((d) => !d), []);

  return (
    <ThemeContext.Provider value={{ isDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
