import * as ts_morph from 'ts-morph';
import { Issue } from '../types';

/**
 * Two-layer cache:
 *   Layer 1: content hash → SourceFile (AST)
 *   Layer 2: content hash → Issue[]
 */
export class CacheManager {
  private astCache: Map<string, ts_morph.SourceFile> = new Map();
  private issueCache: Map<string, Issue[]> = new Map();

  /**
   * Get cached AST (SourceFile) by content hash.
   * Returns undefined if not cached.
   */
  getAstByHash(hash: string): ts_morph.SourceFile | undefined {
    return this.astCache.get(hash);
  }

  /**
   * Cache an AST by content hash.
   */
  cacheAst(hash: string, sourceFile: ts_morph.SourceFile): void {
    this.astCache.set(hash, sourceFile);
  }

  /**
   * Get cached issues by content hash.
   * Returns undefined if not cached.
   */
  getIssuesByHash(hash: string): Issue[] | undefined {
    return this.issueCache.get(hash);
  }

  /**
   * Cache issues by content hash.
   */
  cacheIssues(hash: string, issues: Issue[]): void {
    this.issueCache.set(hash, issues);
  }

  /**
   * Clear Layer 1 (AST) cache.
   */
  clearAstCache(): void {
    this.astCache.clear();
  }

  /**
   * Clear Layer 2 (Issues) cache.
   */
  clearIssueCache(): void {
    this.issueCache.clear();
  }

  /**
   * Clear all cache layers.
   */
  clear(): void {
    this.astCache.clear();
    this.issueCache.clear();
  }

  /**
   * Get cache size info for debugging.
   */
  getCacheStats(): { ast: number; issues: number } {
    return {
      ast: this.astCache.size,
      issues: this.issueCache.size
    };
  }
}
