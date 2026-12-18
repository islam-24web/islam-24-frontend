/**
 * One JSON-LD graph per page: site Organization (publisher) and WebSite are
 * always included with stable @ids, followed by the page's own nodes.
 */
import { JsonLd, type SchemaNode } from "./core";
import { buildOrganization } from "./organization";
import { buildWebsite } from "./website";

export function PageJsonLd({ graph }: { graph: SchemaNode[] }) {
  return <JsonLd graph={[buildOrganization(), buildWebsite(), ...graph]} />;
}
