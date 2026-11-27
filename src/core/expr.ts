import type { Vec3 } from './types.ts';

export type NumExpr = number | string;
export type Vec3Expr = [NumExpr, NumExpr, NumExpr];

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'fn'; name: 'floor' | 'ceil' | 'min' | 'max' | 'abs' | 'round' }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '%' }
  | { kind: 'paren'; value: '(' | ')' }
  | { kind: 'comma' };

const ALLOWED_FNS = new Set(['floor', 'ceil', 'min', 'max', 'abs', 'round']);

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < expr.length && expr[i + 1] >= '0' && expr[i + 1] <= '9')) {
      let end = i;
      while (end < expr.length && ((expr[end] >= '0' && expr[end] <= '9') || expr[end] === '.')) {
        end++;
      }
      const num = Number(expr.slice(i, end));
      if (!Number.isFinite(num)) {
        throw new Error(`Invalid number "${expr.slice(i, end)}" in expression "${expr}"`);
      }
      tokens.push({ kind: 'num', value: num });
      i = end;
      continue;
    }
    if (ch === '$') {
      let end = i + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) {
        end++;
      }
      if (end === i + 1) {
        throw new Error(`Empty variable name "$" in expression "${expr}"`);
      }
      tokens.push({ kind: 'var', name: expr.slice(i + 1, end) });
      i = end;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) {
        end++;
      }
      const ident = expr.slice(i, end);
      if (ALLOWED_FNS.has(ident)) {
        tokens.push({
          kind: 'fn',
          name: ident as 'floor' | 'ceil' | 'min' | 'max' | 'abs' | 'round',
        });
      } else {
        // Allow bare variable name without $ as convenience if present in scope
        tokens.push({ kind: 'var', name: ident });
      }
      i = end;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ kind: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ kind: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression "${expr}"`);
  }
  return tokens;
}

class ExprParser {
  private readonly tokens: Token[];
  private readonly scope: Record<string, number>;
  private readonly raw: string;
  private pos = 0;

  constructor(tokens: Token[], scope: Record<string, number>, raw: string) {
    this.tokens = tokens;
    this.scope = scope;
    this.raw = raw;
  }

  peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  consume(): Token {
    return this.tokens[this.pos++];
  }

  parseAddSub(): number {
    let left = this.parseMulDiv();
    while (true) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseMulDiv();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        this.consume();
        const right = this.parseUnary();
        if ((tok.value === '/' || tok.value === '%') && right === 0) {
          throw new Error(`Division by zero in expression "${this.raw}"`);
        }
        if (tok.value === '*') left *= right;
        else if (tok.value === '/') left /= right;
        else left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  parseUnary(): number {
    const tok = this.peek();
    if (tok?.kind === 'op' && tok.value === '-') {
      this.consume();
      return -this.parseUnary();
    }
    if (tok?.kind === 'op' && tok.value === '+') {
      this.consume();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new Error(`Unexpected end of expression "${this.raw}"`);
    }
    if (tok.kind === 'num') {
      this.consume();
      return tok.value;
    }
    if (tok.kind === 'var') {
      this.consume();
      if (tok.name in this.scope) {
        return this.scope[tok.name];
      }
      if (`$${tok.name}` in this.scope) {
        return this.scope[`$${tok.name}`];
      }
      const available = Object.keys(this.scope).map((k) => (k.startsWith('$') ? k : `$${k}`));
      throw new Error(
        `Unknown variable "$${tok.name}" in expression "${this.raw}". Defined vars: [${available.join(', ')}]`
      );
    }
    if (tok.kind === 'fn') {
      this.consume();
      const open = this.consume();
      if (open?.kind !== 'paren' || open.value !== '(') {
        throw new Error(`Expected '(' after function "${tok.name}" in "${this.raw}"`);
      }
      const args: number[] = [];
      if (this.peek()?.kind !== 'paren' || (this.peek() as { value?: string })?.value !== ')') {
        args.push(this.parseAddSub());
        while (this.peek()?.kind === 'comma') {
          this.consume();
          args.push(this.parseAddSub());
        }
      }
      const close = this.consume();
      if (close?.kind !== 'paren' || close.value !== ')') {
        throw new Error(`Expected ')' closing function "${tok.name}" in "${this.raw}"`);
      }
      if (args.length === 0) {
        throw new Error(`Function "${tok.name}()" requires at least 1 argument in "${this.raw}"`);
      }
      switch (tok.name) {
        case 'floor':
          return Math.floor(args[0]);
        case 'ceil':
          return Math.ceil(args[0]);
        case 'round':
          return Math.round(args[0]);
        case 'abs':
          return Math.abs(args[0]);
        case 'min':
          return Math.min(...args);
        case 'max':
          return Math.max(...args);
      }
    }
    if (tok.kind === 'paren' && tok.value === '(') {
      this.consume();
      const val = this.parseAddSub();
      const close = this.consume();
      if (close?.kind !== 'paren' || close.value !== ')') {
        throw new Error(`Missing closing ')' in expression "${this.raw}"`);
      }
      return val;
    }
    throw new Error(`Unexpected token in expression "${this.raw}"`);
  }

  parseComplete(): number {
    const result = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error(`Unexpected trailing tokens in expression "${this.raw}"`);
    }
    return result;
  }
}

/**
 * Evaluates a numeric constant or safe arithmetic expression string with `$var` substitution.
 * Zero eval() or Function() usage.
 */
export function evalNumExpr(value: NumExpr, scope: Record<string, number> = {}): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid numeric expression value: ${value}`);
    }
    return value;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('Expression string cannot be empty');
  }
  const tokens = tokenize(trimmed);
  const parser = new ExprParser(tokens, scope, trimmed);
  return parser.parseComplete();
}

export function evalIntExpr(value: NumExpr, scope: Record<string, number> = {}): number {
  return Math.round(evalNumExpr(value, scope));
}

export function resolveVec3Expr(
  vec: Vec3Expr,
  scope: Record<string, number> = {},
  originOffset: Vec3 = [0, 0, 0]
): Vec3 {
  return [
    evalIntExpr(vec[0], scope) + originOffset[0],
    evalIntExpr(vec[1], scope) + originOffset[1],
    evalIntExpr(vec[2], scope) + originOffset[2],
  ];
}
