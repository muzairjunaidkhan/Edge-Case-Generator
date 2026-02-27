import { AnalysisJob } from '../types';
import { Logger } from '../utils/logger';

/**
 * FIFO analysis scheduler with max concurrency (2 workers).
 * Two priority levels: HIGH and LOW.
 * HIGH priority jobs jump to front of queue.
 * Deduplicates same file queued twice (keeps latest).
 */
export class AnalysisScheduler {
  private queue: AnalysisJob[] = [];
  private activeWorkers: number = 0;
  private maxConcurrency: number = 2;
  private fileTimestamps: Map<string, number> = new Map();
  private processingCallback: ((job: AnalysisJob) => Promise<void>) | null = null;

  /**
   * Set the processing callback that will be called for each job.
   */
  setProcessingCallback(callback: (job: AnalysisJob) => Promise<void>): void {
    this.processingCallback = callback;
  }

  /**
   * Queue a file for analysis.
   * HIGH priority jobs jump to front (after other HIGH priority jobs).
   * If same file already queued, update timestamp (deduplication).
   */
  enqueue(filePath: string, priority: 'HIGH' | 'LOW'): void {
    const now = Date.now();

    // Check if file already queued
    const existingIndex = this.queue.findIndex(j => j.filePath === filePath);
    if (existingIndex >= 0) {
      // Update timestamp and priority
      this.queue[existingIndex].timestamp = now;
      if (priority === 'HIGH') {
        this.queue[existingIndex].priority = priority;
      }
      return;  // Don't add duplicate
    }

    const job: AnalysisJob = {
      filePath,
      priority,
      timestamp: now
    };

    // Insert in correct position based on priority and FIFO
    if (priority === 'HIGH') {
      // Find the last HIGH priority job
      let insertIndex = this.queue.length;
      for (let i = this.queue.length - 1; i >= 0; i--) {
        if (this.queue[i].priority === 'HIGH') {
          insertIndex = i + 1;
          break;
        }
      }
      this.queue.splice(insertIndex, 0, job);
    } else {
      // Add to end for LOW priority
      this.queue.push(job);
    }

    Logger.info(`Queued ${priority} priority job: ${filePath} (queue size: ${this.queue.length})`);
    this.processNext();
  }

  /**
   * Process next job if workers available.
   */
  private async processNext(): Promise<void> {
    while (this.activeWorkers < this.maxConcurrency && this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) {
        break;
      }

      this.activeWorkers++;
      Logger.info(`Processing job: ${job.filePath} (active: ${this.activeWorkers}/${this.maxConcurrency})`);

      try {
        if (this.processingCallback) {
          await this.processingCallback(job);
        }
      } catch (err) {
        Logger.error(`Job processing failed: ${job.filePath}`, err as Error);
      } finally {
        this.activeWorkers--;
        // Process next job
        this.processNext();
      }
    }
  }

  /**
   * Get current queue size.
   */
  getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Get active worker count.
   */
  getActiveWorkers(): number {
    return this.activeWorkers;
  }

  /**
   * Clear the queue.
   */
  clear(): void {
    this.queue = [];
    this.fileTimestamps.clear();
  }

  /**
   * Get queue status for debugging.
   */
  getStatus(): {
    queueSize: number;
    activeWorkers: number;
    maxConcurrency: number;
  } {
    return {
      queueSize: this.queue.length,
      activeWorkers: this.activeWorkers,
      maxConcurrency: this.maxConcurrency
    };
  }
}
