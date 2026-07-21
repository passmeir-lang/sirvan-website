type JsonLdProps = {
  data: Record<string, unknown>
}

/** رندر اسکیمای JSON-LD — خروجی در HTML استاتیک قرار می‌گیرد */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
