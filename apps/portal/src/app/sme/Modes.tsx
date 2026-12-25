"use client";
import { useEffect, useState } from "react";
import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";
export function Modes({ items }: { items: TabItem[] }) {
  const [mode, changeMode] = useState({ id: "mock", revision: 0 });
  function setMode(id: string) {
    changeMode((prev) => ({ id, revision: prev.revision + 1 }));
  }
  useEffect(() => {
    function select() {
      const id = location.hash.slice(1);
      if (!items.some((t) => t.id === id)) return;
      setMode(id);
      document.getElementById("home-start")?.scrollIntoView();
    }
    select();
    window.addEventListener("hashchange", select);
    window.addEventListener("popstate", select);
    function clicked(event: MouseEvent) {
      const a = (event.target as Element)?.closest("a");
      if (a?.pathname === "/sme" && items.some((t) => "#" + t.id === a.hash)) {
        setMode(a.hash.slice(1));
        document.getElementById("home-start")?.scrollIntoView();
      }
    }
    document.addEventListener("click", clicked);
    return () => {
      document.removeEventListener("click", clicked);
      window.removeEventListener("hashchange", select);
      window.removeEventListener("popstate", select);
    };
  }, [items]);
  return (
    <Tabs
      key={mode.revision}
      initialId={mode.id}
      label="出題の入口"
      items={items}
    />
  );
}
