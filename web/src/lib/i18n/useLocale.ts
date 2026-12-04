"use client";

import { useEffect, useState } from "react";
import type { Locale } from "./types";

/**
 * Citește cookie-ul `locale` în componente client (fără acces la cookies()
 * din Next). Valoarea inițială e "ro" până la primul efect — pe paginile
 * unde flash-ul de limbă contează (nav global), preferă varianta server
 * (cookies() + getT()) și pasează t/locale ca props în loc să folosești hook-ul.
 */
export function useLocale(): Locale {
  const [locale, setLocale] = useState<Locale>("ro");

  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)locale=([^;]+)/);
    const value = match?.[1] as Locale | undefined;
    if (value) setLocale(value);
  }, []);

  return locale;
}
