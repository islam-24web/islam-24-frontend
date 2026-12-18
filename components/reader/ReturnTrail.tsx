"use client";
import { useEffect, useState } from "react";
import { clearTrail, getTrail, type Trail } from "@/lib/reader/storage";

/**
 * After leaving a reading page through the margin ("open full page"), this
 * bar offers one action back to the exact paragraph. Session-only.
 */
export default function ReturnTrail({ here }: { here: string }) {
  const [trail, setT] = useState<Trail | null>(null);
  useEffect(() => {
    const t = getTrail();
    setT(t && t.path !== here ? t : null);
  }, [here]);
  if (!trail) return null;
  const href = `${trail.path}${trail.anchor ? `#${trail.anchor}` : ""}`;
  return (
    <div className="r-trail" role="region" aria-label="العودة">
      <div className="r-container r-trail-row">
        <a className="r-return" href={href}>
          <span aria-hidden="true">›</span> العودة إلى موضع القراءة: <bdi>{trail.label}</bdi>
        </a>
        <button type="button" className="r-icon-button" aria-label="إخفاء" onClick={() => { clearTrail(); setT(null); }}>×</button>
      </div>
    </div>
  );
}
