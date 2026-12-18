import { getSiteUrl } from "@/lib/seo/site";
import { PageJsonLd } from "@/lib/seo/schema/page-graph";
import { breadcrumbNode, webPageNode } from "@/lib/seo/schema/reading";
import { buildItemList } from "@/lib/seo/schema/item-list";

/** One graph for an index page: the collection, its breadcrumb and the items it lists. */
export default function HubJsonLd({ path, name, items }: { path: string; name: string; items: { path: string; name: string }[] }) {
  const site = getSiteUrl();
  const url = `${site}${path}`;
  const graph = [
    webPageNode({ url, name, type: "CollectionPage", aboutId: items.length ? `${url}#list` : undefined }),
    breadcrumbNode(url, [{ name: "الرئيسية", url: site }, { name, url }]),
  ];
  if (items.length) graph.push({ ...buildItemList(items.map((i) => ({ url: `${site}${i.path}`, name: i.name }))), "@id": `${url}#list` });
  return <PageJsonLd graph={graph} />;
}
