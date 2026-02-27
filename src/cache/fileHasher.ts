import * as crypto from 'crypto';

/**
 * Generate SHA1 hash of file content for use as cache key.
 */
export function hashFileContent(content: string): string {
  return crypto.createHash('sha1').update(content, 'utf8').digest('hex');
}
