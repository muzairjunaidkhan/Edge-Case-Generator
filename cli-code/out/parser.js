"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseFunction = parseFunction;
function parseFunction(code) {
    const trimmed = code.trim();
    const isAsync = /\basync\b/.test(trimmed);
    const isArrow = /=>/.test(trimmed);
    const name = extractFunctionName(trimmed);
    const params = extractParams(trimmed);
    const body = extractBody(trimmed);
    const returnType = extractReturnType(trimmed);
    return {
        name,
        params,
        body,
        rawCode: trimmed,
        returnType,
        isAsync,
        isArrow,
    };
}
function extractFunctionName(code) {
    const patterns = [
        /function\s+(\w+)/,
        /(?:const|let|var)\s+(\w+)\s*=/,
        /(\w+)\s*\(/,
        /(\w+)\s*:\s*function/,
        /export\s+(?:default\s+)?function\s+(\w+)/,
    ];
    for (const pattern of patterns) {
        const match = code.match(pattern);
        if (match?.[1]) {
            return match[1];
        }
    }
    return 'anonymous';
}
function extractParams(code) {
    const paramMatch = code.match(/\(([^)]*)\)/);
    if (!paramMatch?.[1]?.trim()) {
        return [];
    }
    const paramString = paramMatch[1].trim();
    const params = [];
    let depth = 0;
    let current = '';
    for (const char of paramString) {
        if (char === '{' || char === '[' || char === '<') {
            depth++;
        }
        if (char === '}' || char === ']' || char === '>') {
            depth--;
        }
        if (char === ',' && depth === 0) {
            params.push(parseParam(current.trim()));
            current = '';
        }
        else {
            current += char;
        }
    }
    if (current.trim()) {
        params.push(parseParam(current.trim()));
    }
    return params;
}
function parseParam(param) {
    const isRest = param.startsWith('...');
    const isDestructured = param.startsWith('{') || param.startsWith('[');
    let cleaned = param.replace(/^\.\.\./, '');
    const isOptional = cleaned.includes('?');
    cleaned = cleaned.replace('?', '');
    let defaultValue = null;
    const defaultMatch = cleaned.match(/=\s*(.+)$/);
    if (defaultMatch) {
        defaultValue = defaultMatch[1].trim();
        cleaned = cleaned.substring(0, cleaned.indexOf('=')).trim();
    }
    let type = null;
    const typeMatch = cleaned.match(/:\s*(.+)$/);
    if (typeMatch) {
        type = typeMatch[1].trim();
        cleaned = cleaned.substring(0, cleaned.indexOf(':')).trim();
    }
    const name = isDestructured ? cleaned : cleaned.replace(/[^a-zA-Z0-9_$]/g, '');
    return {
        name: name || param,
        type,
        defaultValue,
        isRest,
        isOptional,
        isDestructured,
    };
}
function extractBody(code) {
    const braceIndex = code.indexOf('{');
    if (braceIndex === -1) {
        const arrowMatch = code.match(/=>\s*(.+)$/s);
        return arrowMatch?.[1]?.trim() ?? code;
    }
    let depth = 0;
    let start = -1;
    for (let i = 0; i < code.length; i++) {
        if (code[i] === '{') {
            if (depth === 0) {
                start = i;
            }
            depth++;
        }
        if (code[i] === '}') {
            depth--;
            if (depth === 0 && start !== -1) {
                return code.substring(start + 1, i).trim();
            }
        }
    }
    return code.substring(braceIndex + 1).trim();
}
function extractReturnType(code) {
    const match = code.match(/\)\s*:\s*([^{=>]+)/);
    if (match?.[1]) {
        return match[1].trim();
    }
    return null;
}
//# sourceMappingURL=parser.js.map