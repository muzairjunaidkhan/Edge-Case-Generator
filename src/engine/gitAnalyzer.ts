import * as cp from 'child_process';
import * as fs from 'fs';
import { Logger } from '../utils/logger';
import { GitChangeInfo } from '../types';

/**
 * Detects and analyzes git changes in the workspace.
 * Identifies modified, added, and deleted files for incremental analysis.
 */
export class GitAnalyzer {
  private workspaceRoot: string;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
  }

  /**
   * Check if git is available in the workspace.
   */
  isGitAvailable(): boolean {
    try {
      cp.execSync('git rev-parse --git-dir', {
        cwd: this.workspaceRoot,
        stdio: 'pipe'
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get all changed files relative to HEAD.
   */
  async getChangedFiles(): Promise<GitChangeInfo[]> {
    if (!this.isGitAvailable()) {
      return [];
    }

    try {
      const changes: GitChangeInfo[] = [];

      // Get modified and untracked files
      const statusOutput = cp.execSync('git status --porcelain', {
        cwd: this.workspaceRoot,
        encoding: 'utf-8'
      });

      for (const line of statusOutput.trim().split('\n')) {
        if (!line) continue;

        const status = line.substring(0, 2).trim();
        const filePath = line.substring(3).trim();

        const change: GitChangeInfo = {
          filePath: this.workspaceRoot + '/' + filePath,
          status: this.mapGitStatus(status),
          changedLines: new Set(),
          previousPath: undefined
        };

        // For modified files, get changed line ranges
        if (change.status === 'modified') {
          change.changedLines = await this.getChangedLines(filePath);
        }

        changes.push(change);
      }

      Logger.info(`Git: Found ${changes.length} changed files`);
      return changes;
    } catch (err) {
      Logger.warn(`Failed to get git status: ${err}`);
      return [];
    }
  }

  /**
   * Get line ranges that changed in a specific file.
   */
  async getChangedLines(filePath: string): Promise<Set<number>> {
    try {
      const output = cp.execSync(`git diff -U0 -- "${filePath}"`, {
        cwd: this.workspaceRoot,
        encoding: 'utf-8'
      });

      const changed = new Set<number>();

      // Parse unified diff format
      let currentLine = 0;
      for (const line of output.split('\n')) {
        if (line.startsWith('@@')) {
          // Parse hunk header: @@ -old_start,old_count +new_start,new_count @@
          const match = line.match(/@@ -\d+,?\d* \+(\d+)(?:,(\d+))? @@/);
          if (match) {
            currentLine = parseInt(match[1]);
          }
        } else if (line.startsWith('+') && !line.startsWith('+++')) {
          changed.add(currentLine);
          currentLine++;
        } else if (!line.startsWith('-') || line.startsWith('---')) {
          currentLine++;
        }
      }

      return changed;
    } catch {
      return new Set();
    }
  }

  /**
   * Get the diff between HEAD and working directory for a file.
   */
  async getFileDiff(filePath: string): Promise<string> {
    try {
      const diff = cp.execSync(`git diff -- "${filePath}"`, {
        cwd: this.workspaceRoot,
        encoding: 'utf-8'
      });
      return diff;
    } catch {
      return '';
    }
  }

  /**
   * Check if a specific line was changed.
   */
  async wasLineChanged(filePath: string, lineNumber: number): Promise<boolean> {
    const changed = await this.getChangedLines(filePath);
    return changed.has(lineNumber);
  }

  /**
   * Get commit history for a file.
   */
  async getFileHistory(filePath: string, maxCommits = 10): Promise<{ hash: string; message: string; author: string; date: Date }[]> {
    try {
      const output = cp.execSync(`git log -n ${maxCommits} --pretty=format:%H%n%s%n%an%n%ai --no-merges -- "${filePath}"`, {
        cwd: this.workspaceRoot,
        encoding: 'utf-8'
      });

      const entries: { hash: string; message: string; author: string; date: Date }[] = [];
      const lines = output.split('\n');

      for (let i = 0; i < lines.length; i += 4) {
        if (i + 3 < lines.length) {
          entries.push({
            hash: lines[i],
            message: lines[i + 1],
            author: lines[i + 2],
            date: new Date(lines[i + 3])
          });
        }
      }

      return entries;
    } catch {
      return [];
    }
  }

  /**
   * Map git status codes to standard format.
   */
  private mapGitStatus(status: string): GitChangeInfo['status'] {
    if (status === 'M' || status === 'MM') return 'modified';
    if (status === 'A' || status === 'AM') return 'added';
    if (status === 'D' || status === 'DM') return 'deleted';
    if (status === 'R') return 'renamed';
    return 'modified';
  }
}
