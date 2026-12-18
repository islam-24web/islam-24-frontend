import { Amiri_Quran, IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic } from "next/font/google";
import AudioProvider from "@/components/media/AudioProvider";
import PersistentPlayer from "@/components/media/PersistentPlayer";
import OfflineNotice from "@/components/chrome/OfflineNotice";

// Reading faces (OFL). The Qur'anic face is only used on verbatim passages and
// is not preloaded, so other pages never download it.
const ui = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-ui", display: "swap" });
const reading = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-reading", display: "swap" });
const quran = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-quran", display: "swap", preload: false });

/**
 * The reading pages (Qur'an passages, audio, video, journeys, sources, saved)
 * keep the site's header and footer from the root layout and add their own
 * paper-and-ink scope, so nothing here changes the look of the other pages.
 */
export default function ReaderLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`r-scope ${ui.variable} ${reading.variable} ${quran.variable}`}>
      <AudioProvider>
        {children}
        <PersistentPlayer />
        <OfflineNotice />
      </AudioProvider>
    </div>
  );
}
