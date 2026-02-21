export interface FunctionInfo {
  name: string;
  params: ParamInfo[];
  body: string;
  rawCode: string;
  returnType: string | null;
  isAsync: boolean;
  isArrow: boolean;
}

export interface ParamInfo {
  name: string;
  type: string | null;
  defaultValue: string | null;
  isRest: boolean;
  isOptional: boolean;
  isDestructured: boolean;
}

export interface TestCase {
  input: string;
  expectedOutput: string;
  reason: string;
}

export interface TestCategory {
  category: string;
  icon: string;
  cases: TestCase[];
}

export interface BreakingCase {
  scenario: string;
  input: string;
  reason: string;
  severity: 'high' | 'medium' | 'low';
}

export interface DefensiveImprovement {
  issue: string;
  suggestion: string;
  code: string;
}

export interface AnalysisResult {
  functionName: string;
  summary: string;
  assumptions: string[];
  testCategories: TestCategory[];
  breakingCases: BreakingCase[];
  defensiveImprovements: DefensiveImprovement[];
}
