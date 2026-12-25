"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export function ExamFrame({
  children,
  exam,
}: {
  children: ReactNode;
  exam: ReactNode;
}) {
  const path = usePathname();
  return path === "/sme" || path.startsWith("/sme/") ? exam : children;
}
