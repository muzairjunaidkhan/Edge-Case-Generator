import * as vscode from 'vscode';

/**
 * Centralized logger that writes all messages to a dedicated OutputChannel.
 */
export class Logger {
  private static channel: vscode.OutputChannel;

  static initialize(): void {
    this.channel = vscode.window.createOutputChannel('CodeGuard Logs');
  }

  static info(message: string): void {
    if (this.channel) {
      this.channel.appendLine(`[INFO] ${new Date().toISOString()}: ${message}`);
    }
  }

  static error(message: string, err?: Error): void {
    if (this.channel) {
      const errMsg = err ? `\n${err.message}\n${err.stack}` : '';
      this.channel.appendLine(`[ERROR] ${new Date().toISOString()}: ${message}${errMsg}`);
    }
  }

  static warn(message: string): void {
    if (this.channel) {
      this.channel.appendLine(`[WARN] ${new Date().toISOString()}: ${message}`);
    }
  }

  static show(): void {
    if (this.channel) {
      this.channel.show();
    }
  }
}
