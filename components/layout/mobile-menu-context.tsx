"use client";
import { createContext, useContext, useState } from "react";

const Ctx = createContext<{ isOpen: boolean; toggle: () => void; close: () => void }>({
  isOpen: false, toggle: () => {}, close: () => {},
});

export function MobileMenuProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Ctx.Provider value={{ isOpen, toggle: () => setIsOpen(o => !o), close: () => setIsOpen(false) }}>
      {children}
    </Ctx.Provider>
  );
}

export const useMobileMenu = () => useContext(Ctx);
