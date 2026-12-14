/**
 * Escape serialized JSON for a native JSON-LD script's text child.
 * Keep JSON.stringify at the call site so its replacer, spacing, errors and
 * evaluation order remain unchanged. JSON.parse recovers the original values.
 */
const jsonLdEscapes = new Map([
  ['<', '\\u003c'],
  ['>', '\\u003e'],
  ['&', '\\u0026'],
  ['\u2028', '\\u2028'],
  ['\u2029', '\\u2029'],
]);

export function escapeJsonLd(serialized: string | undefined): string | undefined {
  return serialized?.replace(/[<>&\u2028\u2029]/g, character => jsonLdEscapes.get(character) ?? character);
}
