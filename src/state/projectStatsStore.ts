import { Issue } from '../types';

/**
 * Central in-memory store tracking analysis statistics across the project.
 */
export class ProjectStatsStore {
  private filesAnalyzed: Set<string> = new Set();
  private issuesByFile: Map<string, Issue[]> = new Map();

  /**
   * Register or update issues for a file.
   */
  updateFileIssues(filePath: string, issues: Issue[]): void {
    this.filesAnalyzed.add(filePath);
    this.issuesByFile.set(filePath, issues);
  }

  /**
   * Remove a file from tracking (e.g., on delete).
   */
  removeFile(filePath: string): void {
    this.filesAnalyzed.delete(filePath);
    this.issuesByFile.delete(filePath);
  }

  /**
   * Get count of analyzed files.
   */
  getFilesAnalyzedCount(): number {
    return this.filesAnalyzed.size;
  }

  /**
   * Get issues for a specific file.
   */
  getFileIssues(filePath: string): Issue[] {
    return this.issuesByFile.get(filePath) || [];
  }

  /**
   * Get all files with their issues.
   */
  getAllFiles(): Map<string, Issue[]> {
    return new Map(this.issuesByFile);
  }

  /**
   * Get total error count (critical issues).
   */
  getTotalErrors(): number {
    let count = 0;
    for (const issues of this.issuesByFile.values()) {
      count += issues.filter(i => i.severity === 'critical').length;
    }
    return count;
  }

  /**
   * Get total warning count (high + medium issues).
   */
  getTotalWarnings(): number {
    let count = 0;
    for (const issues of this.issuesByFile.values()) {
      count += issues.filter(i => i.severity === 'high' || i.severity === 'medium').length;
    }
    return count;
  }

  /**
   * Get total info count (low severity issues).
   */
  getTotalInfo(): number {
    let count = 0;
    for (const issues of this.issuesByFile.values()) {
      count += issues.filter(i => i.severity === 'low').length;
    }
    return count;
  }

  /**
   * Calculate quality score: clamp(100 - (errors*5 + warnings*2 + info*0.5), 0, 100)
   */
  getQualityScore(): number {
    const errors = this.getTotalErrors();
    const warnings = this.getTotalWarnings();
    const info = this.getTotalInfo();

    const score = 100 - (errors * 5 + warnings * 2 + info * 0.5);
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Clear all data.
   */
  clear(): void {
    this.filesAnalyzed.clear();
    this.issuesByFile.clear();
  }
}
