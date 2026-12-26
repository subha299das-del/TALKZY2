// Keep the API origin independent from authentication and storage providers.
// Set EXPO_PUBLIC_API_BASE_URL to the HTTPS origin of the rented VPS at cutover.
export const TALKZY_API_URL = String(
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://talkzy-api.talkzy.workers.dev'
).trim().replace(/\\/+$/, '');

if (!/^https:\\/\\//i.test(TALKZY_API_URL)) {
  throw new Error('TALKZY_API_URL must use HTTPS.');
}
