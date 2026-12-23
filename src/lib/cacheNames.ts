/**
 * Cache Storage buckets, in one place so the app and the service worker can
 * never end up sharing a bucket. If they did, the service worker's eviction
 * policy could delete a surah the user downloaded on purpose.
 */
export const USER_AUDIO_CACHE = 'noor-audio-user-v1';
export const SW_AUDIO_CACHE = 'noor-audio-sw-v1';
export const DATA_CACHE = 'noor-data';
