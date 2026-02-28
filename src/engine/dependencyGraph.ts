import * as ts_morph from 'ts-morph';
import { Logger } from '../utils/logger';
import { DependencyGraph, DependencyNode, DependencyEdge, CircularDependency } from '../types';
import { FileHasher } from '../cache/fileHasher';

/**
 * Builds and manages a dependency graph for incremental re-analysis.
 * Tracks which files import which other files and detects circular dependencies.
 */
export class DependencyGraphManager {
  private graph: DependencyGraph = {
    nodes: new Map(),
    edges: []
  };
  private circularCycles: Map<string, CircularDependency[]> = new Map();
  private fileHasher: FileHasher;

  constructor(fileHasher: FileHasher) {
    this.fileHasher = fileHasher;
  }

  /**
   * Build the dependency graph by analyzing all source files.
   */
  async buildGraph(sourceFiles: ts_morph.SourceFile[]): Promise<void> {
    this.graph.nodes.clear();
    this.graph.edges = [];
    this.circularCycles.clear();

    // Create nodes for each file
    const fileMap = new Map<string, ts_morph.SourceFile>();
    for (const sf of sourceFiles) {
      const filePath = sf.getFilePath();
      fileMap.set(filePath, sf);
      
      const hash = await this.fileHasher.hash(sf.getFullText());
      this.graph.nodes.set(filePath, {
        filePath,
        imports: [],
        importers: [],
        lastAnalyzed: 0,
        hash
      });
    }

    // Extract import edges
    for (const sf of sourceFiles) {
      const filePath = sf.getFilePath();
      const imports = this.extractImports(sf, fileMap);
      const node = this.graph.nodes.get(filePath)!;
      node.imports = imports;

      for (const importPath of imports) {
        const importerNode = this.graph.nodes.get(importPath);
        if (importerNode) {
          importerNode.importers.push(filePath);
        }

        this.graph.edges.push({
          from: filePath,
          to: importPath,
          isCircular: false
        });
      }
    }

    // Detect circular dependencies
    this.detectCircularDependencies();
    Logger.info(`Dependency graph built: ${sourceFiles.length} files, ${this.graph.edges.length} edges, ${this.circularCycles.size} cycles`);
  }

  /**
   * Extract all import statements from a source file.
   */
  private extractImports(sourceFile: ts_morph.SourceFile, fileMap: Map<string, ts_morph.SourceFile>): string[] {
    const imports: Set<string> = new Set();

    const visitNode = (node: ts_morph.Node) => {
      // Handle import statements
      if (ts_morph.Node.isImportDeclaration(node)) {
        const moduleSpec = node.getModuleSpecifierValue();
        if (moduleSpec) {
          const resolved = this.resolveModulePath(sourceFile, moduleSpec, fileMap);
          if (resolved) imports.add(resolved);
        }
      }

      // Handle require() calls
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isIdentifier(expr) && expr.getText() === 'require') {
          const args = node.getArguments();
          if (args.length > 0 && ts_morph.Node.isStringLiteral(args[0])) {
            const moduleSpec = args[0].getLiteralValue();
            const resolved = this.resolveModulePath(sourceFile, moduleSpec, fileMap);
            if (resolved) imports.add(resolved);
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return Array.from(imports);
  }

  /**
   * Resolve a module path to an actual file path.
   */
  private resolveModulePath(sourceFile: ts_morph.SourceFile, moduleSpec: string, fileMap: Map<string, ts_morph.SourceFile>): string | null {
    // Skip node_modules and external packages
    if (moduleSpec.startsWith('.')) {
      const sourceDir = sourceFile.getDirectoryPath();
      let resolved = '';

      if (moduleSpec.endsWith('.js') || moduleSpec.endsWith('.ts') || moduleSpec.endsWith('.jsx') || moduleSpec.endsWith('.tsx')) {
        resolved = sourceDir + '/' + moduleSpec;
      } else {
        // Try with .ts, .js extensions
        for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
          const candidate = sourceDir + '/' + moduleSpec + ext;
          if (fileMap.has(candidate)) {
            return candidate;
          }
        }
      }

      if (fileMap.has(resolved)) {
        return resolved;
      }
    }

    return null;
  }

  /**
   * Detect circular dependencies using DFS.
   */
  private detectCircularDependencies(): void {
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const dfs = (node: string, path: string[]): void => {
      visited.add(node);
      recursionStack.add(node);
      path.push(node);

      const graphNode = this.graph.nodes.get(node);
      if (!graphNode) return;

      for (const dep of graphNode.imports) {
        if (!visited.has(dep)) {
          dfs(dep, [...path]);
        } else if (recursionStack.has(dep)) {
          // Found a cycle
          const cycleStart = path.indexOf(dep);
          const cycle = path.slice(cycleStart).concat([dep]);
          const cycleKey = cycle.sort().join(' -> ');
          
          if (!this.circularCycles.has(cycleKey)) {
            this.circularCycles.set(cycleKey, [{
              cycle,
              length: cycle.length - 1,
              severity: cycle.length - 1 > 3 ? 'critical' : 'high'
            }]);
          }

          // Mark edges as circular
          for (let i = 0; i < cycle.length - 1; i++) {
            const edge = this.graph.edges.find(e => e.from === cycle[i] && e.to === cycle[i + 1]);
            if (edge) edge.isCircular = true;
          }
        }
      }

      recursionStack.delete(node);
    };

    for (const nodeKey of this.graph.nodes.keys()) {
      if (!visited.has(nodeKey)) {
        dfs(nodeKey, []);
      }
    }
  }

  /**
   * Get files affected by a change to the given file.
   * This includes the file itself and all its dependents (transitive).
   */
  getAffectedFiles(filePath: string): Set<string> {
    const affected = new Set<string>();
    const visited = new Set<string>();

    const collectDependents = (file: string) => {
      if (visited.has(file)) return;
      visited.add(file);
      affected.add(file);

      const node = this.graph.nodes.get(file);
      if (node) {
        for (const importer of node.importers) {
          collectDependents(importer);
        }
      }
    };

    collectDependents(filePath);
    return affected;
  }

  /**
   * Get all files that the given file depends on (transitive).
   */
  getDependencies(filePath: string, transitive = true): Set<string> {
    const deps = new Set<string>();
    const visited = new Set<string>();

    const collect = (file: string) => {
      if (visited.has(file)) return;
      visited.add(file);

      const node = this.graph.nodes.get(file);
      if (node) {
        for (const imp of node.imports) {
          deps.add(imp);
          if (transitive) collect(imp);
        }
      }
    };

    if (transitive) {
      collect(filePath);
    } else {
      const node = this.graph.nodes.get(filePath);
      if (node) return new Set(node.imports);
    }

    return deps;
  }

  /**
   * Get all circular dependency cycles.
   */
  getCircularDependencies(): CircularDependency[] {
    return Array.from(this.circularCycles.values()).flat();
  }

  /**
   * Update a node's hash and timestamp.
   */
  updateNode(filePath: string, hash: string): void {
    const node = this.graph.nodes.get(filePath);
    if (node) {
      node.hash = hash;
      node.lastAnalyzed = Date.now();
    }
  }

  /**
   * Check if a file's content changed (requires re-analysis).
   */
  async hasChanged(filePath: string, newContent: string): Promise<boolean> {
    const node = this.graph.nodes.get(filePath);
    if (!node) return true;

    const newHash = await this.fileHasher.hashContent(newContent);
    return node.hash !== newHash;
  }

  /**
   * Get graph representation for diagnostics.
   */
  getGraph(): DependencyGraph {
    return this.graph;
  }

  /**
   * Get nodes that need re-analysis based on time threshold.
   */
  getStaleFiles(maxAgeMsecs: number): Set<string> {
    const stale = new Set<string>();
    const now = Date.now();

    for (const [filePath, node] of this.graph.nodes) {
      if (now - node.lastAnalyzed > maxAgeMsecs) {
        stale.add(filePath);
      }
    }

    return stale;
  }
}
