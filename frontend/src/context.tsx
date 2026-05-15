import React, { createContext, useContext, useEffect, useState } from "react";
import { Lang } from "./i18n";
import { session, User } from "./api";

interface AppCtx {
  user: User | null;
  setUser: (u: User | null) => Promise<void>;
  lang: Lang;
  setLang: (l: Lang) => Promise<void>;
  ready: boolean;
}

const Ctx = createContext<AppCtx>({
  user: null,
  setUser: async () => {},
  lang: "kn",
  setLang: async () => {},
  ready: false,
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setU] = useState<User | null>(null);
  const [lang, setL] = useState<Lang>("kn");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const u = await session.getUser();
      const l = await session.getLang();
      setU(u);
      setL(l);
      setReady(true);
    })();
  }, []);

  const setUser = async (u: User | null) => {
    if (u) await session.setUser(u);
    else await session.clear();
    setU(u);
  };

  const setLang = async (l: Lang) => {
    await session.setLang(l);
    setL(l);
  };

  return (
    <Ctx.Provider value={{ user, setUser, lang, setLang, ready }}>
      {children}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
