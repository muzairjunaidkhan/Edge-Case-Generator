import * as ts_morph from 'ts-morph';
import { Logger } from '../utils/logger';
import { DeadCodeIssue } from '../types';

/**
 * Detects dead code: unused variables, functions, classes, imports, and unreachable code.
 */
export class DeadCodeDetector {
  private project: ts_morph.Project;

  constructor(project: ts_morph.Project) {
    this.project = project;
  }

  /**
   * Detect all forms of dead code in a source file.
   */
  detectDeadCode(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];

    issues.push(...this.detectUnusedImports(sourceFile));
    issues.push(...this.detectUnusedVariables(sourceFile));
    issues.push(...this.detectUnusedFunctions(sourceFile));
    issues.push(...this.detectUnusedClasses(sourceFile));
    issues.push(...this.detectUnreachableCode(sourceFile));

    return issues;
  }

  /**
   * Detect unused imports.
   */
  private detectUnusedImports(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];
    const imports = sourceFile.getImportDeclarations();

    for (const imp of imports) {
      const defaultImport = imp.getDefaultImport();
      const namedImports = imp.getNamedImports();

      if (defaultImport) {
        const name = defaultImport.getText();
        const references = this.countReferences(sourceFile, name);

        if (references === 0) {
          const { line, column } = sourceFile.getLineAndColumnAtPos(imp.getStart());
          issues.push({
            ruleId: 'deadCode:unused-import',
            message: `Unused import '${name}'`,
            severity: 'low',
            line,
            column,
            endLine: line,
            endColumn: column + name.length,
            deadCodeType: 'unused-import',
            references: 0
          });
        }
      }

      for (const named of namedImports) {
        const name = named.getName();
        const references = this.countReferences(sourceFile, name);

        if (references === 0) {
          const { line, column } = sourceFile.getLineAndColumnAtPos(named.getStart());
          issues.push({
            ruleId: 'deadCode:unused-import',
            message: `Unused import '${name}'`,
            severity: 'low',
            line,
            column,
            endLine: line,
            endColumn: column + name.length,
            deadCodeType: 'unused-import',
            references: 0
          });
        }
      }
    }

    return issues;
  }

  /**
   * Detect unused variables and parameters.
   */
  private detectUnusedVariables(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];

    const variables = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.VariableDeclaration);

    for (const varDecl of variables) {
      const name = varDecl.getName();

      // Skip _-prefixed variables (convention for intentionally unused)
      if (name.startsWith('_')) continue;

      const references = this.countReferences(sourceFile, name, varDecl);

      if (references === 0) {
        const { line, column } = sourceFile.getLineAndColumnAtPos(varDecl.getStart());
        issues.push({
          ruleId: 'deadCode:unused-variable',
          message: `Unused variable '${name}'`,
          severity: 'low',
          line,
          column,
          endLine: line,
          endColumn: column + name.length,
          deadCodeType: 'unused-variable',
          references: 0
        });
      }
    }

    return issues;
  }

  /**
   * Detect unused functions.
   */
  private detectUnusedFunctions(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];

    const functions = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.FunctionDeclaration);

    for (const func of functions) {
      const name = func.getName();
      if (!name) continue;

      // Skip exported functions and _-prefixed functions
      if (func.isExported() || name.startsWith('_')) continue;

      const references = this.countReferences(sourceFile, name, func);

      if (references === 0) {
        const { line, column } = sourceFile.getLineAndColumnAtPos(func.getStart());
        issues.push({
          ruleId: 'deadCode:unused-function',
          message: `Unused function '${name}'`,
          severity: 'medium',
          line,
          column,
          endLine: line,
          endColumn: column + name.length,
          deadCodeType: 'unused-function',
          references: 0
        });
      }
    }

    return issues;
  }

  /**
   * Detect unused classes.
   */
  private detectUnusedClasses(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];

    const classes = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.ClassDeclaration);

    for (const cls of classes) {
      const name = cls.getName();
      if (!name) continue;

      // Skip exported classes
      if (cls.isExported()) continue;

      const references = this.countReferences(sourceFile, name, cls);

      if (references === 0) {
        const { line, column } = sourceFile.getLineAndColumnAtPos(cls.getStart());
        issues.push({
          ruleId: 'deadCode:unused-class',
          message: `Unused class '${name}'`,
          severity: 'medium',
          line,
          column,
          endLine: line,
          endColumn: column + name.length,
          deadCodeType: 'unused-class',
          references: 0
        });
      }
    }

    return issues;
  }

  /**
   * Detect unreachable code.
   */
  private detectUnreachableCode(sourceFile: ts_morph.SourceFile): DeadCodeIssue[] {
    const issues: DeadCodeIssue[] = [];

    // Detect code after return, throw, or break
    const functions = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.FunctionDeclaration);

    for (const func of functions) {
      const body = func.getBody();
      if (!body) continue;

      // Get statements from the body - work with nodes directly
      const statements: ts_morph.Node[] = [];
      body.forEachChild(child => {
        if (ts_morph.Node.isStatement(child)) {
          statements.push(child);
        }
      });
      let foundTerminal = false;

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i];

        // Check if statement is return, throw, break, or continue
        if (ts_morph.Node.isReturnStatement(stmt) ||
            ts_morph.Node.isThrowStatement(stmt) ||
            ts_morph.Node.isBreakStatement(stmt) ||
            ts_morph.Node.isContinueStatement(stmt)) {
          foundTerminal = true;
        }

        // Mark subsequent statements as unreachable
        if (foundTerminal && i + 1 < statements.length) {
          const nextStmt = statements[i + 1];
          if (!ts_morph.Node.isEmptyStatement(nextStmt)) {
            const { line, column } = sourceFile.getLineAndColumnAtPos(nextStmt.getStart());
            issues.push({
              ruleId: 'deadCode:unreachable-code',
              message: `Unreachable code after ${stmt.getKindName()}`,
              severity: 'high',
              line,
              column,
              endLine: sourceFile.getLineAndColumnAtPos(nextStmt.getEnd()).line,
              endColumn: sourceFile.getLineAndColumnAtPos(nextStmt.getEnd()).column,
              deadCodeType: 'unreachable-code',
              references: 0
            });
            break; // Only report first unreachable block
          }
        }
      }
    }

    return issues;
  }

  /**
   * Count how many references exist for a given name in the file.
   */
  private countReferences(sourceFile: ts_morph.SourceFile, name: string, excludeNode?: ts_morph.Node): number {
    let count = 0;

    const visitNode = (node: ts_morph.Node) => {
      if (node === excludeNode) return;

      if (ts_morph.Node.isIdentifier(node) && node.getText() === name) {
        count++;
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);

    // Subtract 1 for the declaration itself
    return Math.max(0, count - 1);
  }
}
