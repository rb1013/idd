import { StoredFile, storagePathFromUrl } from './tutorialStorage.ts';

export const AVATAR_BUCKET = 'avatars';   // guardian + learner profile photos

/**
 * Photo files that are safe to delete for this guardian, from profile photo URLs — used when an account
 * or learner is deleted. A file is skipped unless its name belongs to this guardian: the app names
 * uploads `guardian-<guardianId>-…` (guardian's own photo) or `<guardianId>-…` (their learner's photo,
 * uploaded by the guardian). photo_url is writable by the guardian, so without this check a guardian
 * could point it at another family's photo and have it deleted along with their own account.
 */
export function avatarFilesSafeToDelete(urls: (string | null | undefined)[], guardianId: string): StoredFile[] {
  const ownPrefixes = [`guardian-${guardianId}-`, `${guardianId}-`];
  const files: StoredFile[] = [];
  for (const url of new Set(urls.filter((u): u is string => !!u))) {
    const path = storagePathFromUrl(url, AVATAR_BUCKET);
    if (!path || path.includes('/') || !ownPrefixes.some(p => path.startsWith(p))) continue;
    files.push({ bucket: AVATAR_BUCKET, path });
  }
  return files;
}
