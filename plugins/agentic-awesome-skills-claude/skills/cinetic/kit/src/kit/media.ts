import { staticFile } from 'remotion';

// Require a simple public-relative file name. Keep the render offline and review the
// actual files (including links, formats and permissions) before starting Chromium.
export const localMedia = (name: string) => {
  if (typeof name !== 'string' || name.length > 512 ||
      !/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.(?:jpg|jpeg|png|webp|avif|gif|wav|mp3|m4a|ogg|flac|aac)$/i.test(name)) {
    if (typeof name !== 'string' || !/^reels\/(?:cloud|delta|shore|tide|farms|waves)\.svg$/.test(name)) {
      throw new Error('Use an approved local media path under public/');
    }
  }
  return staticFile(name);
};
