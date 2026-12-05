---
id: browser-api-retries
title: An API your page depends on fails now and then. How would you design retries and the failure UI?
alsoAsked: How do you handle API retries and failures gracefully?
followUps:
  - q: Which failures should you retry, and which should you not?
    a: >-
      The example here retries every non-OK response; in production, retry only network errors, timeouts, `429` and
      temporary 5xx like `502`, `503` and `504`. Most 4xx such as `400`, `403` or `404` will fail again, so retrying
      just adds load. If the response has a `Retry-After` header, wait at least that long instead of using your own
      delay.
  - q: Is it safe to retry a POST that places an order or takes a payment?
    a: >-
      Only if the API is idempotent for that request. The client generates an idempotency key once per user action and
      sends the same key with every retry, often as an `Idempotency-Key` header, so the server returns the original
      result instead of creating a duplicate. GET, PUT and DELETE are idempotent by definition; POST is not.
  - q: Why add jitter to exponential backoff?
    a: >-
      If thousands of clients fail at the same moment, plain exponential backoff makes them retry at the same moments
      too, hitting the recovering server in waves. Randomising each delay, for example picking a random value up to the
      backoff, spreads the retries out. Cap the maximum delay and the number of attempts as well.
difficulty: medium
tags: [networking, data-fetching, senior]
order: 7
answer: >-
  I handle API failures with proper loading, error, empty, and retry states. For retry logic, I use limited retries,
  exponential backoff, cancellation, and user-friendly fallback UI.
note: >-
  The doc's `fetchWithRetry` retried immediately and returned `response.json()` without `await`, so a JSON parse error
  skipped the retry. The example now awaits the body and waits with exponential backoff, as the list recommends.
  Only retry transient failures: network errors, 408, 429 (respect `Retry-After`) and 5xx. A 400, 401, 403 or 404 will fail the same way again, so return it immediately.
---

### Practical approach

- Show loading state
- Handle error state
- Retry failed request
- Use exponential backoff
- Avoid infinite retries
- Show fallback UI
- Log errors
- Allow manual retry

### Example

```ts
async function fetchWithRetry<T>(url: string, retries: number = 3, delay: number = 500): Promise<T> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Request failed");
    }

    const data: T = await response.json();
    return data;
  } catch (error) {
    if (retries <= 1) {
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, delay));
    return fetchWithRetry<T>(url, retries - 1, delay * 2);
  }
}
```
