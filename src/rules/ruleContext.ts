/**
 * RuleContext is defined in types.ts as the central context passed to each rule.
 * This file serves as a reference point for rule implementations.
 * 
 * Every rule.analyze(context: RuleContext) receives:
 *   - sourceFile: ts-morph SourceFile (AST + file model)
 *   - typeChecker: ts-morph TypeChecker (type inference)
 *   - filePath: absolute path to the file
 *   - fileContent: full text content of the file
 *   - isBrowserContext: boolean indicating if DOM libs are in tsconfig
 * 
 * See types.ts for full RuleContext interface definition.
 */

export {};
