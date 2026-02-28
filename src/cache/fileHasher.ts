import * as crypto from 'crypto';

/**
 * Generate SHA1 hash of file content for use as cache key.
 */
export function hashFileContent(content: string): string {
  return crypto.createHash('sha1').update(content, 'utf8').digest('hex');
}
/**
 * Helper class for file hashing operations.
 */
export class FileHasher {
  /**
   * Hash file content.
   */
  hashContent(content: string): Promise<string> {
    return Promise.resolve(hashFileContent(content));
  }

  /**
   * Hash file content synchronously.
   */
  hashContentSync(content: string): string {
    return hashFileContent(content);
  }

  /**
   * Hash file content (alias for hashContent).
   */
  async hash(content: string): Promise<string> {
    return hashFileContent(content);
  }
}