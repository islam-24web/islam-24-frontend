"use client";
import { useEffect, useState } from "react";

/** Tells the reader when the connection drops; pages already open stay readable. */
export default function OfflineNotice() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="r-offline">
      لا يوجد اتصال بالإنترنت. ما فُتح من صفحات يبقى مقروءًا، والانتقال إلى صفحات جديدة يحتاج اتصالًا.
    </div>
  );
}
