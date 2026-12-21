const originalFetch = globalThis.fetch;

// The official CLI resolves public template refs through GitHub's REST API.
// Authenticated requests avoid anonymous API rate limits in CI. Keep the token
// confined to api.github.com and never attach it to archive or other URLs.
globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (new URL(url).hostname !== "api.github.com" || !process.env.GITHUB_TOKEN) {
    return originalFetch(input, init);
  }

  const headers = new Headers(input instanceof Request ? input.headers : undefined);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
  headers.set("authorization", `Bearer ${process.env.GITHUB_TOKEN}`);
  return originalFetch(input, { ...init, headers });
};
