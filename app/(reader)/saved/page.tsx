import type { Metadata } from "next";
import SavedList from "@/components/reader/SavedList";
import Breadcrumb from "@/components/reader/Breadcrumb";

export const metadata: Metadata = { title: "المحفوظات على هذا الجهاز", robots: { index: false, follow: false } };

export default function SavedPage() {
  return (
    <div className="r-container r-narrow" style={{ paddingBlock: "2.5rem 4rem" }}>
      <Breadcrumb items={[{ href: "/", label: "الرئيسية" }]} />
      <h1 className="r-h1">المحفوظات على هذا الجهاز</h1>
      <p className="r-lede">ما تحفظه هنا يبقى في متصفحك فقط، ولا يُرسل إلى أي خادم. لا حسابات ولا مزامنة.</p>
      <SavedList />
    </div>
  );
}
