import type { JsonLdNode } from '@/lib/seo';

/**
 * Renders JSON-LD structured data as an inline `<script>`.
 *
 * A top-level array of nodes is valid JSON-LD and is understood by Google's
 * Rich Results Test and the Schema.org validator. `<` is escaped so the JSON
 * can never terminate the surrounding script element.
 */
export function JsonLd({ data }: { data: JsonLdNode | JsonLdNode[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
