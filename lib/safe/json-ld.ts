/**
 * Serialises a JSON-LD payload for an inline <script> element.
 *
 * JSON.stringify alone is not safe inside HTML: a CMS value containing
 * "</script>" would close the element early and let the rest run as markup.
 * Escaping "<", ">", "&" and the JS line separators keeps the payload valid
 * JSON while making it inert as HTML (OWASP XSS prevention, rule 3.1).
 */
export function serializeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
