// Supabase connection and helpers used by both the postcards (app.js) and recipes (recipes.js) sections.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configured = SUPABASE_URL.startsWith('https://');
export const db = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
export const session = { user: null };

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fmt = (d) => (d ? new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// Phone photos are 3-5 MB; shrink to max 1600px JPEG (~300 KB) to stay inside the 1 GB free storage.
async function compress(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}

export async function upload(file) {
  const path = `${session.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await db.storage.from('photos').upload(path, await compress(file), { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

export const removeFiles = (paths) => paths.length && db.storage.from('photos').remove(paths);

// storage paths -> { path: signed URL } valid for an hour
export async function signedUrls(paths) {
  if (!paths.length) return {};
  const { data, error } = await db.storage.from('photos').createSignedUrls(paths, 3600);
  if (error) throw error;
  return Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
}
