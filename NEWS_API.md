# Safety news API contract

The home page expects the private backend to expose `GET /api/news` on the configured `API_BASE_URL`.

The backend fetches current items from official Indian sources (PIB, RBI, CERT-In, and NCPCR), deduplicates them, and refreshes its server-side cache when needed, at most six hours apart while the service is active. Do not hard-code or fabricate stories. Keep API credentials on the server. The browser refreshes the feed on page load, offers a manual refresh, and rechecks after 24 hours while the page remains open. Topics without matching recent items will have no stories; the feed must not invent coverage.

## Response

Return JSON in this shape:

```json
{
  "updatedAt": "2026-12-06T09:00:00Z",
  "items": [
    {
      "title": "A recent safety news headline",
      "summary": "A short, factual summary written from the source article.",
      "publisher": "Publisher name",
      "sourceUrl": "https://publisher.example/news/original-article",
      "publishedAt": "2026-12-06T07:30:00Z",
      "category": "Cyber Security"
    }
  ]
}
```

`sourceUrl` must link to the original article, not a search page or publisher home page. Use one of these exact category values so the topic filter works:

- `Cyber Security`
- `Child Safety`
- `Personal Safety`
- `Women Safety`
- `Digital Safety`
- `Financial Safety`

Prefer stories published in the last seven days, return up to 40 items, and leave out entries without a verifiable publisher and article link. Keep summaries short, neutral, and attributed. The front end accepts HTTPS source links only and treats returned text as untrusted input.

The frontend calls the backend origin already configured in `script.js`; configure backend CORS to allow the deployed Safe Sphere frontend origin. The endpoint should return a useful non-2xx status when the upstream news sources are unavailable rather than serving fabricated fallback items.
