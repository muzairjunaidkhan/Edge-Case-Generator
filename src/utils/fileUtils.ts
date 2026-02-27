import * as path from 'path';
import * as ts_morph from 'ts-morph';

const SUPPORTED_EXTENSIONS = ['.js', '.ts', '.jsx', '.tsx'];

/**
 * Get line and column from ts-morph SourceFile position.
 */
export function getLineAndColumn(sourceFile: ts_morph.SourceFile, pos: number): { line: number; column: number } {
  const lineAndColumn = sourceFile.getLineAndColumnAtPos(pos);
  return {
    line: lineAndColumn.line,
    column: lineAndColumn.column
  };
}

/**
 * Check if a file path should be analyzed based on its extension.
 */
export function isSupportedFile(filePath: string): boolean {
  const ext = path.extname(filePath);
  return SUPPORTED_EXTENSIONS.includes(ext);
}

/**
 * Check if a file path is ignored based on ignorePaths list (prefix matching).
 * @param filePath Absolute file path
 * @param ignorePaths List of ignore patterns (e.g., ["node_modules", "dist"])
 */
export function isIgnoredPath(filePath: string, ignorePaths: string[]): boolean {
  const normalizedPath = filePath.replace(/\\/g, '/');
  
  for (const ignorePattern of ignorePaths) {
    const normalized = ignorePattern.replace(/\\/g, '/');
    if (normalizedPath.includes('/' + normalized + '/') || 
        normalizedPath.startsWith(normalized + '/') ||
        normalizedPath.includes('\\' + normalized + '\\') ||
        normalizedPath.startsWith(normalized + '\\')) {
      return true;
    }
  }
  
  return false;
}

/**
 * Normalize file path for comparison (forward slashes, lowercase on Windows).
 */
export function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/').toLowerCase();
}
