"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getResume, isOptedIn, storageAvailable, type ResumePoint } from "@/lib/reader/storage";

/** Quiet resume line: only for readers who opted in and have a saved point. */
export default function ResumeLine() {
  const [p, setP] = useState<ResumePoint | null>(null);
  useEffect(() => { if (storageAvailable() && isOptedIn()) setP(getResume()); }, []);
  if (!p) return null;
  return (
    <p className="r-resume" style={{ marginBlockStart: "1.5rem" }}>
      <span>تابع من حيث توقفت</span>
      <Link className="r-link" href={`${p.path}${p.anchor ? `#${p.anchor}` : ""}`}>متابعة</Link>
      <Link className="r-citation" href="/saved">المحفوظات</Link>
    </p>
  );
}
