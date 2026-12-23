import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { userDirectoryFor } from '../auth/userDirectory';
import type { ServerConfig } from '../config';
import type { FastifyInstance } from 'fastify';
import { AUTHOR_ACCOUNT, AUTHOR_PHOTO_PATH } from '../../shared/author';

export interface AuthorPhoto {
  readonly mime: string;
  readonly bytes: Buffer;
}

/** Reads the author's current profile photo; null when the profile has none. */
export type AuthorPhotoReader = () => Promise<AuthorPhoto | null>;

interface PhotoStore {
  getResumeCandidate(candidateId: string): { readonly photoMediaId?: string } | null;
  getCandidateMedia(candidateId: string, mediaId: string): AuthorPhoto | null;
}

/**
 * One source for the photo: the account's current profile photo
 * (`resume_drafts.photoMediaId` → `candidate_media`), never a copy in git.
 */
export function profilePhotoReader(config: ServerConfig, store: PhotoStore): AuthorPhotoReader {
  return async () => {
    const databasePath = config.databasePath;
    if (databasePath === ':memory:' || !existsSync(databasePath)) return null;
    const database = new DatabaseSync(databasePath, { readOnly: true });
    let candidateId: string | undefined;
    try {
      candidateId = (await userDirectoryFor(config, database).userByUsername(AUTHOR_ACCOUNT))?.candidateId ?? undefined;
    } finally {
      database.close();
    }
    if (!candidateId) return null;
    const mediaId = store.getResumeCandidate(candidateId)?.photoMediaId;
    return mediaId ? store.getCandidateMedia(candidateId, mediaId) : null;
  };
}

const PHOTO_TTL_MS = 5 * 60_000;

export function registerAuthorRoutes(
  app: FastifyInstance,
  options: { readonly readPhoto?: AuthorPhotoReader },
): void {
  let cached: { at: number; photo: AuthorPhoto | null } | undefined;

  // The author page itself is the prerendered `author.html`, served by the runtime document router.
  app.get(AUTHOR_PHOTO_PATH, async (request, reply) => {
    const now = Date.now();
    if (!cached || now - cached.at > PHOTO_TTL_MS) {
      try {
        cached = { at: now, photo: (await options.readPhoto?.()) ?? null };
      } catch (error) {
        request.log.error({ err: error }, 'author photo read failed');
        cached = { at: now, photo: null };
      }
    }
    if (!cached.photo) return reply.code(404).header('X-Robots-Tag', 'noindex').send('Нет фото');
    return reply
      .type(cached.photo.mime)
      .header('Cache-Control', 'public, max-age=3600')
      .header('X-Content-Type-Options', 'nosniff')
      .send(cached.photo.bytes);
  });
}
