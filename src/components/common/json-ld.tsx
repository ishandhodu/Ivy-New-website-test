export interface JsonLdProps {
  /** One schema.org object, or several rendered as separate scripts. */
  data: object | readonly object[];
}

/**
 * Renders schema.org JSON-LD. `<` is escaped so a string in the data can never
 * close the `<script>` early. Server Component — no JS ships for it.
 */
export const JsonLd = ({ data }: JsonLdProps) => (
  <>
    {(Array.isArray(data) ? data : [data]).map((d, i) => (
      <script
        key={i}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }}
      />
    ))}
  </>
);
