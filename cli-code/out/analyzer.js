"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeFunction = analyzeFunction;
function analyzeFunction(info) {
    const summary = generateSummary(info);
    const assumptions = detectAssumptions(info);
    const testCategories = generateAllTestCategories(info);
    const breakingCases = identifyBreakingCases(info);
    const defensiveImprovements = suggestImprovements(info);
    return {
        functionName: info.name,
        summary,
        assumptions,
        testCategories,
        breakingCases,
        defensiveImprovements,
    };
}
function generateSummary(info) {
    const lines = [];
    const asyncLabel = info.isAsync ? 'an async ' : 'a ';
    const arrowLabel = info.isArrow ? 'arrow ' : '';
    lines.push(`This is ${asyncLabel}${arrowLabel}function named "${info.name}".`);
    if (info.params.length > 0) {
        const paramNames = info.params.map((p) => {
            let desc = p.name;
            if (p.type) {
                desc += `: ${p.type}`;
            }
            if (p.defaultValue) {
                desc += ` (default: ${p.defaultValue})`;
            }
            if (p.isOptional) {
                desc += ' (optional)';
            }
            if (p.isRest) {
                desc += ' (rest)';
            }
            return desc;
        });
        lines.push(`It accepts ${info.params.length} parameter(s): ${paramNames.join(', ')}.`);
    }
    else {
        lines.push('It takes no parameters.');
    }
    if (info.returnType) {
        lines.push(`It returns a value of type "${info.returnType}".`);
    }
    const patterns = detectPatterns(info.body);
    if (patterns.length > 0) {
        lines.push(`Detected operations: ${patterns.join(', ')}.`);
    }
    return lines.join(' ');
}
function detectPatterns(body) {
    const patterns = [];
    const checks = [
        [/\.length/, 'length checks'],
        [/\.split\(/, 'string splitting'],
        [/\.join\(/, 'array joining'],
        [/\.map\(/, 'array mapping'],
        [/\.filter\(/, 'array filtering'],
        [/\.reduce\(/, 'array reduction'],
        [/\.indexOf|\.includes/, 'search/includes'],
        [/\.slice|\.substring/, 'string/array slicing'],
        [/\.trim\(/, 'string trimming'],
        [/\.toLowerCase|\.toUpperCase/, 'case conversion'],
        [/\.replace\(/, 'string replacement'],
        [/\.match|\.test|RegExp/, 'regex operations'],
        [/parseInt|parseFloat|Number\(/, 'number parsing'],
        [/Math\./, 'math operations'],
        [/JSON\.parse|JSON\.stringify/, 'JSON operations'],
        [/new Date|\.getTime/, 'date operations'],
        [/\.push|\.pop|\.shift|\.unshift/, 'array mutation'],
        [/\.sort\(/, 'sorting'],
        [/for\s*\(|\.forEach/, 'iteration'],
        [/if\s*\(|switch\s*\(/, 'conditional logic'],
        [/try\s*{|catch\s*\(/, 'error handling'],
        [/await\s/, 'async/await'],
        [/\.then\(/, 'promise chains'],
        [/throw\s/, 'error throwing'],
        [/typeof\s/, 'type checking'],
        [/Object\.keys|Object\.values|Object\.entries/, 'object traversal'],
        [/\[.*\]/, 'array/property access'],
        [/\+\s*['"`]|['"`]\s*\+/, 'string concatenation'],
        [/\/\s*[^/]/, 'division'],
        [/\%/, 'modulo'],
    ];
    for (const [regex, label] of checks) {
        if (regex.test(body)) {
            patterns.push(label);
        }
    }
    return patterns;
}
function detectAssumptions(info) {
    const assumptions = [];
    const body = info.body;
    for (const param of info.params) {
        if (!param.type && !param.defaultValue) {
            assumptions.push(`Parameter "${param.name}" has no type annotation — assumes caller passes the correct type.`);
        }
    }
    if (!/typeof\s/.test(body) && !/instanceof\s/.test(body)) {
        assumptions.push('No runtime type checks — assumes all inputs are of the expected type.');
    }
    if (!/null|undefined|!= null|!== null|!== undefined|\?\.|!\./i.test(body)) {
        assumptions.push('No null/undefined guards — assumes inputs are never null or undefined.');
    }
    if (/\.length/.test(body) && !/\.length\s*[><=!]/.test(body)) {
        assumptions.push('Accesses .length without checking if the value exists first.');
    }
    if (/\[\w+\]/.test(body) && !/hasOwnProperty|in\s/.test(body)) {
        assumptions.push('Uses bracket notation to access properties without checking existence.');
    }
    if (/JSON\.parse/.test(body) && !/try\s*{/.test(body)) {
        assumptions.push('Calls JSON.parse without try-catch — assumes input is always valid JSON.');
    }
    if (/\//.test(body) && !/\/\s*0|=== 0|!== 0/.test(body)) {
        assumptions.push('Performs division without checking for division by zero.');
    }
    if (/\.split\(/.test(body)) {
        assumptions.push('Uses .split() — assumes the delimiter always exists in the string.');
    }
    if (/parseInt|parseFloat/.test(body)) {
        assumptions.push('Parses string to number — assumes the string is a valid numeric format.');
    }
    if (info.isAsync) {
        assumptions.push('Async function — assumes promises resolve successfully (unless error-handled).');
    }
    if (info.params.length === 0) {
        assumptions.push('Takes no parameters — may depend on external state or closures.');
    }
    return assumptions;
}
function generateAllTestCategories(info) {
    const categories = [];
    categories.push(generateNormalCases(info));
    categories.push(generateBoundaryCases(info));
    categories.push(generateEmptyNullCases(info));
    categories.push(generateInvalidTypeCases(info));
    categories.push(generateStressTestCases(info));
    categories.push(generateDuplicateCases(info));
    categories.push(generateUnexpectedStructureCases(info));
    categories.push(generateSecurityCases(info));
    categories.push(generateRealWorldFailureCases(info));
    return categories;
}
function generateNormalCases(info) {
    const cases = [];
    const args = info.params;
    if (args.length === 0) {
        cases.push({
            input: `${info.name}()`,
            expectedOutput: 'Expected normal return value',
            reason: 'Basic invocation with no arguments to verify default behavior.',
        });
    }
    else {
        const sampleInputs = args.map((p) => getSampleValue(p, 'normal')).join(', ');
        cases.push({
            input: `${info.name}(${sampleInputs})`,
            expectedOutput: 'Expected correct return value',
            reason: 'Standard call with typical, valid inputs.',
        });
        if (args.length > 1) {
            const altInputs = args.map((p) => getSampleValue(p, 'normal-alt')).join(', ');
            cases.push({
                input: `${info.name}(${altInputs})`,
                expectedOutput: 'Expected correct return value',
                reason: 'Another set of typical values to ensure consistency.',
            });
        }
        for (const param of args.filter((a) => a.defaultValue)) {
            const withoutDefault = args.map((p) => p.name === param.name ? 'undefined' : getSampleValue(p, 'normal')).join(', ');
            cases.push({
                input: `${info.name}(${withoutDefault})`,
                expectedOutput: `Should use default: ${param.defaultValue}`,
                reason: `Verify default value for "${param.name}" is applied correctly.`,
            });
        }
    }
    return { category: 'Normal Cases', icon: '✅', cases };
}
function generateBoundaryCases(info) {
    const cases = [];
    for (const param of info.params) {
        const type = inferType(param, info.body);
        if (type === 'number') {
            cases.push({ input: `${param.name} = 0`, expectedOutput: 'Handle zero correctly', reason: 'Zero is a common boundary value for numbers.' }, { input: `${param.name} = -1`, expectedOutput: 'Handle negative correctly', reason: 'Negative numbers often expose off-by-one errors.' }, { input: `${param.name} = 1`, expectedOutput: 'Handle minimum positive', reason: 'Smallest positive integer — important for loops/indexes.' }, { input: `${param.name} = Number.MAX_SAFE_INTEGER`, expectedOutput: 'Handle large number', reason: 'Tests behavior near integer overflow boundary.' }, { input: `${param.name} = Number.MIN_SAFE_INTEGER`, expectedOutput: 'Handle min safe integer', reason: 'Tests extreme negative boundary.' }, { input: `${param.name} = 0.1 + 0.2`, expectedOutput: 'Handle floating-point imprecision', reason: 'Floating-point arithmetic can produce unexpected results (0.30000000000000004).' });
        }
        if (type === 'string') {
            cases.push({ input: `${param.name} = ""`, expectedOutput: 'Handle empty string', reason: 'Empty string is the boundary for string inputs.' }, { input: `${param.name} = " "`, expectedOutput: 'Handle whitespace-only string', reason: 'Whitespace strings may pass truthy checks but are logically empty.' }, { input: `${param.name} = "a"`, expectedOutput: 'Handle single character', reason: 'Minimum non-empty string — tests single character handling.' });
        }
        if (type === 'array') {
            cases.push({ input: `${param.name} = []`, expectedOutput: 'Handle empty array', reason: 'Empty array boundary — methods like [0] return undefined.' }, { input: `${param.name} = [1]`, expectedOutput: 'Handle single element', reason: 'Single-element array — edge for reduce, sort, etc.' }, { input: `${param.name} = [1, 2]`, expectedOutput: 'Handle two elements', reason: 'Minimum array for comparison operations.' });
        }
    }
    if (cases.length === 0) {
        cases.push({
            input: `${info.name}()`,
            expectedOutput: 'Verify boundary behavior',
            reason: 'Test function at the edges of its expected input domain.',
        });
    }
    return { category: 'Boundary Values', icon: '🔲', cases };
}
function generateEmptyNullCases(info) {
    const cases = [];
    for (const param of info.params) {
        cases.push({ input: `${param.name} = null`, expectedOutput: 'Should not throw or handle gracefully', reason: 'Null input tests — many functions crash on null.property access.' }, { input: `${param.name} = undefined`, expectedOutput: 'Should not throw or handle gracefully', reason: 'Undefined is the default for missing arguments.' });
        const type = inferType(param, info.body);
        if (type === 'string') {
            cases.push({ input: `${param.name} = ""`, expectedOutput: 'Handle empty string', reason: 'Empty string is falsy — may cause issues in truthiness checks.' });
        }
        if (type === 'array') {
            cases.push({ input: `${param.name} = []`, expectedOutput: 'Handle empty array', reason: 'Empty array is truthy but has no elements — forEach does nothing, reduce may throw.' });
        }
        if (type === 'object') {
            cases.push({ input: `${param.name} = {}`, expectedOutput: 'Handle empty object', reason: 'Empty object has no keys — Object.keys() returns [], property access returns undefined.' });
        }
    }
    if (cases.length === 0) {
        cases.push({
            input: `${info.name}()`,
            expectedOutput: 'Function handles no-arg call',
            reason: 'Calling with no arguments when function may depend on external state.',
        });
    }
    return { category: 'Empty / Nullish Inputs', icon: '🕳️', cases };
}
function generateInvalidTypeCases(info) {
    const cases = [];
    for (const param of info.params) {
        const type = inferType(param, info.body);
        const invalidTypes = [
            { value: '42', label: 'number' },
            { value: '"hello"', label: 'string' },
            { value: 'true', label: 'boolean' },
            { value: '[1, 2, 3]', label: 'array' },
            { value: '{ key: "value" }', label: 'object' },
            { value: '() => {}', label: 'function' },
            { value: 'Symbol("test")', label: 'symbol' },
        ];
        for (const invalid of invalidTypes) {
            if (invalid.label !== type) {
                cases.push({
                    input: `${param.name} = ${invalid.value}`,
                    expectedOutput: 'Should reject or handle gracefully',
                    reason: `Passing a ${invalid.label} when ${type || 'unknown type'} is expected — tests type resilience.`,
                });
            }
        }
    }
    if (cases.length === 0) {
        cases.push({
            input: 'Pass unexpected types',
            expectedOutput: 'Should handle type mismatch',
            reason: 'No params detected, but callers may pass unexpected arguments.',
        });
    }
    return { category: 'Invalid Data Types', icon: '🚫', cases };
}
function generateStressTestCases(info) {
    const cases = [];
    for (const param of info.params) {
        const type = inferType(param, info.body);
        if (type === 'string') {
            cases.push({ input: `${param.name} = "a".repeat(1_000_000)`, expectedOutput: 'Should complete without timeout', reason: 'Very long string tests performance and memory limits.' }, { input: `${param.name} = "\\n".repeat(100_000)`, expectedOutput: 'Should handle many newlines', reason: 'Large multi-line strings can break split/regex operations.' });
        }
        if (type === 'number') {
            cases.push({ input: `${param.name} = Infinity`, expectedOutput: 'Should handle Infinity', reason: 'Infinity can cause infinite loops or unexpected math results.' }, { input: `${param.name} = -Infinity`, expectedOutput: 'Should handle -Infinity', reason: 'Negative infinity is a valid number but breaks most logic.' }, { input: `${param.name} = NaN`, expectedOutput: 'Should handle NaN', reason: 'NaN !== NaN and propagates through all arithmetic — common bug source.' });
        }
        if (type === 'array') {
            cases.push({ input: `${param.name} = Array(1_000_000).fill(0)`, expectedOutput: 'Should complete without timeout', reason: 'Large array tests O(n) or worse performance.' }, { input: `${param.name} = Array(100).fill(Array(100).fill(0))`, expectedOutput: 'Should handle nested arrays', reason: 'Deeply nested arrays can cause stack overflow in recursive functions.' });
        }
    }
    if (cases.length === 0) {
        cases.push({
            input: 'Call in a tight loop 10,000 times',
            expectedOutput: 'Should complete under 1 second',
            reason: 'Stress test for functions that may have hidden performance issues.',
        });
    }
    return { category: 'Large Input Stress Tests', icon: '💪', cases };
}
function generateDuplicateCases(info) {
    const cases = [];
    for (const param of info.params) {
        const type = inferType(param, info.body);
        if (type === 'array') {
            cases.push({ input: `${param.name} = [1, 1, 1, 1, 1]`, expectedOutput: 'Handle all-duplicate array', reason: 'All-same elements may break uniqueness assumptions or comparisons.' }, { input: `${param.name} = [1, 2, 1, 2, 1]`, expectedOutput: 'Handle repeating pattern', reason: 'Repeating patterns can expose issues in dedup or grouping logic.' });
        }
        if (type === 'string') {
            cases.push({ input: `${param.name} = "aaaaaa"`, expectedOutput: 'Handle repeated characters', reason: 'Repeated chars may break regex or pattern matching.' }, { input: `${param.name} = "abcabc"`, expectedOutput: 'Handle repeated substring', reason: 'Repeated substrings can cause unexpected split/match results.' });
        }
        if (type === 'object') {
            cases.push({
                input: `${param.name} = { a: 1, b: 1, c: 1 }`,
                expectedOutput: 'Handle duplicate values in object',
                reason: 'Duplicate values with unique keys can break value-based lookups.',
            });
        }
    }
    if (cases.length === 0) {
        cases.push({
            input: 'Call with identical args multiple times',
            expectedOutput: 'Should return consistent results (idempotent)',
            reason: 'Repeated calls should produce the same result if function is pure.',
        });
    }
    return { category: 'Duplicate / Repeated Values', icon: '🔁', cases };
}
function generateUnexpectedStructureCases(info) {
    const cases = [];
    for (const param of info.params) {
        const type = inferType(param, info.body);
        if (type === 'object') {
            cases.push({ input: `${param.name} = { unexpectedKey: "value" }`, expectedOutput: 'Handle missing expected keys', reason: 'Object missing required keys can cause undefined property access.' }, { input: `${param.name} = Object.create(null)`, expectedOutput: 'Handle prototype-less object', reason: 'Object.create(null) has no prototype — toString, hasOwnProperty don\'t exist.' }, { input: `${param.name} = new Proxy({}, { get: () => "trap" })`, expectedOutput: 'Handle proxied objects', reason: 'Proxy objects can return unexpected values for any property access.' });
        }
        if (type === 'array') {
            cases.push({ input: `${param.name} = [1, "two", null, undefined, {}, []]`, expectedOutput: 'Handle mixed-type array', reason: 'Mixed types in arrays can break type-specific operations.' }, { input: `(() => { const a = [1,2,3]; a[10] = 99; return a; })()`, expectedOutput: 'Handle sparse array', reason: 'Sparse arrays have "holes" — iteration behaves differently.' });
        }
        cases.push({
            input: `${param.name} = Object.freeze(${type === 'array' ? '[1,2,3]' : '{ a: 1 }'})`,
            expectedOutput: 'Handle frozen input',
            reason: 'Frozen objects/arrays silently fail on mutation in non-strict mode, throw in strict mode.',
        });
    }
    if (cases.length === 0) {
        cases.push({
            input: 'Override prototype methods before calling',
            expectedOutput: 'Should still work correctly',
            reason: 'Monkey-patching prototypes can break functions relying on built-in methods.',
        });
    }
    return { category: 'Unexpected Object Structure', icon: '🏗️', cases };
}
function generateSecurityCases(info) {
    const cases = [];
    const body = info.body;
    for (const param of info.params) {
        const type = inferType(param, body);
        if (type === 'string') {
            cases.push({ input: `${param.name} = '<script>alert("xss")</script>'`, expectedOutput: 'Should sanitize or escape HTML', reason: 'XSS attack vector — raw HTML injection.' }, { input: `${param.name} = "'; DROP TABLE users; --"`, expectedOutput: 'Should not execute SQL', reason: 'SQL injection attempt — tests input sanitization.' }, { input: `${param.name} = "{{constructor.constructor('return this')()}}"`, expectedOutput: 'Should not execute template injection', reason: 'Server-side template injection can lead to RCE.' }, { input: `${param.name} = "../../../etc/passwd"`, expectedOutput: 'Should reject path traversal', reason: 'Path traversal attack — accessing files outside intended directory.' }, { input: `${param.name} = "\\x00\\x01\\x02"`, expectedOutput: 'Should handle control characters', reason: 'Null bytes and control chars can bypass validation or corrupt data.' });
        }
        if (type === 'object') {
            cases.push({ input: `${param.name} = { "__proto__": { "isAdmin": true } }`, expectedOutput: 'Should not pollute prototype', reason: 'Prototype pollution attack — can modify behavior of all objects.' }, { input: `${param.name} = { "constructor": { "prototype": { "isAdmin": true } } }`, expectedOutput: 'Should not allow constructor override', reason: 'Constructor-based prototype pollution variant.' });
        }
    }
    if (/eval\(|Function\(|setTimeout\(.*,/.test(body)) {
        cases.push({
            input: 'Inject code via string parameter',
            expectedOutput: 'Should not execute injected code',
            reason: 'Function uses eval/Function/setTimeout with strings — code injection risk.',
        });
    }
    if (cases.length === 0) {
        cases.push({
            input: 'Pass crafted malicious inputs',
            expectedOutput: 'Function should be resilient',
            reason: 'General security audit — ensure no injection or pollution vectors.',
        });
    }
    return { category: 'Security Edge Cases', icon: '🔒', cases };
}
function generateRealWorldFailureCases(info) {
    const cases = [];
    const body = info.body;
    if (/\.length/.test(body)) {
        cases.push({
            input: 'Unicode string: "👨‍👩‍👧‍👦🏳️‍🌈"',
            expectedOutput: 'Correct length handling for emoji',
            reason: 'Emoji and combined characters have .length > 1 per visual character.',
        });
    }
    if (/new Date|Date\./.test(body)) {
        cases.push({ input: 'Date at DST boundary: "2024-03-10T02:30:00"', expectedOutput: 'Handle DST transition correctly', reason: 'This time may not exist in some timezones due to DST spring-forward.' }, { input: 'Date: "2024-02-29" (leap year)', expectedOutput: 'Handle leap year correctly', reason: 'Feb 29 only exists in leap years — common date validation bug.' }, { input: 'Date: "Invalid Date"', expectedOutput: 'Handle invalid date string', reason: 'new Date("Invalid") creates an Invalid Date object — NaN comparisons.' });
    }
    if (/JSON\.parse/.test(body)) {
        cases.push({ input: 'Malformed JSON: "{ key: value }"', expectedOutput: 'Should throw or handle parse error', reason: 'JSON.parse throws on invalid JSON — unquoted keys are invalid.' }, { input: 'JSON with BigInt: \'{"id": 9007199254740993}\'', expectedOutput: 'Handle precision loss', reason: 'Numbers beyond Number.MAX_SAFE_INTEGER lose precision in JSON.parse.' });
    }
    if (/fetch|axios|http|request/.test(body)) {
        cases.push({ input: 'Network timeout scenario', expectedOutput: 'Should handle timeout gracefully', reason: 'Network requests can timeout — function should not hang indefinitely.' }, { input: 'Server returns 500 error', expectedOutput: 'Should handle server errors', reason: 'API calls can fail server-side — need error handling for non-2xx responses.' });
    }
    if (/\.sort\(/.test(body)) {
        cases.push({
            input: 'Array with undefined elements: [3, undefined, 1, undefined, 2]',
            expectedOutput: 'Undefined elements sorted to end',
            reason: 'Array.sort moves undefined to the end regardless of comparator.',
        });
    }
    cases.push({ input: 'Call function twice rapidly (race condition)', expectedOutput: 'Both calls return correctly', reason: 'Concurrent calls can cause race conditions if function has shared state.' }, { input: 'Call after environment change (e.g., timezone, locale)', expectedOutput: 'Should be locale-independent or handle explicitly', reason: 'Functions using toLocaleDateString, Intl, etc. behave differently across locales.' });
    return { category: 'Real-World Failure Scenarios', icon: '🌍', cases };
}
function identifyBreakingCases(info) {
    const cases = [];
    const body = info.body;
    for (const param of info.params) {
        if (!param.type && !param.defaultValue) {
            cases.push({
                scenario: `Passing null/undefined for "${param.name}"`,
                input: `${info.name}(${info.params.map((p) => p.name === param.name ? 'null' : getSampleValue(p, 'normal')).join(', ')})`,
                reason: 'No null guard or type check — accessing properties on null will throw TypeError.',
                severity: 'high',
            });
        }
    }
    if (/JSON\.parse/.test(body) && !/try/.test(body)) {
        cases.push({
            scenario: 'Invalid JSON input',
            input: `${info.name}("not json")`,
            reason: 'JSON.parse will throw SyntaxError on invalid JSON — no try-catch detected.',
            severity: 'high',
        });
    }
    if (/\.split\(/.test(body)) {
        cases.push({
            scenario: 'Calling .split() on non-string',
            input: 'Pass a number or null instead of a string',
            reason: '.split() only exists on strings — will throw TypeError on other types.',
            severity: 'high',
        });
    }
    if (/\[(\w+)\]/.test(body)) {
        cases.push({
            scenario: 'Accessing index/key on empty collection',
            input: 'Pass an empty array or object',
            reason: 'Bracket access on empty collections returns undefined — chained operations will fail.',
            severity: 'medium',
        });
    }
    if (/\.reduce\(/.test(body)) {
        cases.push({
            scenario: 'Calling .reduce() on empty array without initial value',
            input: 'Pass an empty array',
            reason: 'Array.reduce() with no initial value throws TypeError on empty arrays.',
            severity: 'high',
        });
    }
    if (/\/\s*\w/.test(body)) {
        cases.push({
            scenario: 'Division by zero',
            input: 'Set divisor parameter to 0',
            reason: 'Division by zero returns Infinity — may cause downstream calculation errors.',
            severity: 'medium',
        });
    }
    if (info.isAsync && !/try/.test(body)) {
        cases.push({
            scenario: 'Unhandled promise rejection',
            input: 'Trigger an error inside the async function',
            reason: 'Async function without try-catch will produce unhandled promise rejections.',
            severity: 'medium',
        });
    }
    if (/eval\(|new Function/.test(body)) {
        cases.push({
            scenario: 'Code injection via eval/Function',
            input: 'Pass malicious code string as input',
            reason: 'eval() and new Function() execute arbitrary code — critical security vulnerability.',
            severity: 'high',
        });
    }
    return cases;
}
function suggestImprovements(info) {
    const improvements = [];
    const body = info.body;
    if (!/typeof\s/.test(body) && info.params.length > 0) {
        const checks = info.params.map((p) => {
            const type = inferType(p, body);
            return `  if (typeof ${p.name} !== '${type || 'string'}') {\n    throw new TypeError('${p.name} must be a ${type || 'string'}');\n  }`;
        }).join('\n');
        improvements.push({
            issue: 'No input type validation',
            suggestion: 'Add type checks at the start of the function for runtime safety.',
            code: checks,
        });
    }
    if (!/null|undefined|!= null|\?\./i.test(body) && info.params.length > 0) {
        const guards = info.params.map((p) => `  if (${p.name} == null) {\n    throw new Error('${p.name} is required');\n  }`).join('\n');
        improvements.push({
            issue: 'No null/undefined guards',
            suggestion: 'Add null checks to prevent TypeError on property access.',
            code: guards,
        });
    }
    if (/JSON\.parse/.test(body) && !/try/.test(body)) {
        improvements.push({
            issue: 'Unprotected JSON.parse',
            suggestion: 'Wrap JSON.parse in try-catch to handle malformed input.',
            code: '  try {\n    const parsed = JSON.parse(input);\n  } catch (e) {\n    throw new Error(`Invalid JSON: ${e.message}`);\n  }',
        });
    }
    if (/\.reduce\(/.test(body)) {
        improvements.push({
            issue: 'Array.reduce without initial value safety',
            suggestion: 'Always provide an initial value to .reduce() or check array length first.',
            code: '  if (arr.length === 0) return defaultValue;\n  return arr.reduce((acc, val) => /* ... */, initialValue);',
        });
    }
    if (info.isAsync && !/try/.test(body)) {
        improvements.push({
            issue: 'Async function without error handling',
            suggestion: 'Wrap async logic in try-catch to handle rejections.',
            code: '  try {\n    const result = await riskyOperation();\n    return result;\n  } catch (error) {\n    console.error("Operation failed:", error);\n    throw error;\n  }',
        });
    }
    if (/eval\(|new Function/.test(body)) {
        improvements.push({
            issue: 'Use of eval() or new Function()',
            suggestion: 'Replace eval/Function with safer alternatives (JSON.parse, switch statements, maps).',
            code: '  // Instead of eval(expression), use:\n  const operations = { "+": (a,b) => a+b, "-": (a,b) => a-b };\n  return operations[operator](a, b);',
        });
    }
    if (improvements.length === 0) {
        improvements.push({
            issue: 'General hardening',
            suggestion: 'Consider adding input validation, error boundaries, and logging for production readiness.',
            code: '  // Add at the top of the function:\n  console.assert(/* preconditions */);\n  // Add error boundaries:\n  try { /* main logic */ } catch(e) { /* handle gracefully */ }',
        });
    }
    return improvements;
}
function inferType(param, body) {
    if (param.type) {
        const t = param.type.toLowerCase();
        if (t.includes('string')) {
            return 'string';
        }
        if (t.includes('number') || t.includes('int') || t.includes('float')) {
            return 'number';
        }
        if (t.includes('boolean') || t.includes('bool')) {
            return 'boolean';
        }
        if (t.includes('[]') || t.includes('array')) {
            return 'array';
        }
        if (t.includes('object') || t.includes('{')) {
            return 'object';
        }
        return t;
    }
    if (param.defaultValue) {
        const d = param.defaultValue;
        if (/^['"`]/.test(d)) {
            return 'string';
        }
        if (/^\d/.test(d) || d === 'NaN' || d === 'Infinity') {
            return 'number';
        }
        if (d === 'true' || d === 'false') {
            return 'boolean';
        }
        if (d.startsWith('[')) {
            return 'array';
        }
        if (d.startsWith('{')) {
            return 'object';
        }
    }
    const name = param.name.toLowerCase();
    if (/str|name|text|label|title|msg|message|path|url|email|description|content|word|char/.test(name)) {
        return 'string';
    }
    if (/num|count|index|length|size|amount|total|price|age|id|limit|offset|page|max|min|width|height/.test(name)) {
        return 'number';
    }
    if (/is[A-Z]|has[A-Z]|should|can|enable|disable|flag|active|visible|bool/.test(name)) {
        return 'boolean';
    }
    if (/arr|list|items|elements|collection|values|results|rows|data/.test(name)) {
        return 'array';
    }
    if (/obj|config|options|settings|params|props|meta|headers|payload|body/.test(name)) {
        return 'object';
    }
    if (/callback|handler|fn|func|cb|on[A-Z]|listener/.test(name)) {
        return 'function';
    }
    const pName = param.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`${pName}\.length`).test(body)) {
        return 'string';
    }
    if (new RegExp(`${pName}\.map\(`).test(body) || new RegExp(`${pName}\.filter\(`).test(body)) {
        return 'array';
    }
    if (new RegExp(`${pName}\s*[+\-*/]\s*\d`).test(body)) {
        return 'number';
    }
    if (new RegExp(`Object\.keys\(${pName}\)`).test(body)) {
        return 'object';
    }
    return 'unknown';
}
function getSampleValue(param, variant) {
    if (param.defaultValue && variant === 'normal') {
        return param.defaultValue;
    }
    const type = param.type?.toLowerCase() ?? param.name.toLowerCase();
    if (/string|name|text|str/.test(type)) {
        return variant === 'normal-alt' ? '"world"' : '"hello"';
    }
    if (/number|num|count|int|float/.test(type)) {
        return variant === 'normal-alt' ? '10' : '5';
    }
    if (/boolean|bool/.test(type)) {
        return variant === 'normal-alt' ? 'false' : 'true';
    }
    if (/array|\[]|list/.test(type)) {
        return variant === 'normal-alt' ? '[4, 5, 6]' : '[1, 2, 3]';
    }
    if (/object|config|options/.test(type)) {
        return variant === 'normal-alt' ? '{ b: 2 }' : '{ a: 1 }';
    }
    return variant === 'normal-alt' ? '"test"' : '"value"';
}
//# sourceMappingURL=analyzer.js.map