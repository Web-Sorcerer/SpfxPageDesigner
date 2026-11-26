export type HighlightLanguage = 'css' | 'javascript';

export type TokenType =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'literal'
  | 'builtin'
  | 'number'
  | 'function'
  | 'property'
  | 'selector'
  | 'atrule'
  | 'color';

export interface IToken {
  type: TokenType;
  text: string;
}

const toMap = (words: string): { [word: string]: boolean } => {
  const map: { [word: string]: boolean } = {};
  words.split(' ').forEach((w: string) => { map[w] = true; });
  return map;
};
const has = (map: { [word: string]: boolean }, word: string): boolean =>
  Object.prototype.hasOwnProperty.call(map, word);

const JS_KEYWORDS = toMap(
  'async await break case catch class const continue debugger default delete do else export extends finally for ' +
  'from function if import in instanceof let new of return static super switch throw try typeof var void while with yield'
);
const JS_LITERALS = toMap('true false null undefined NaN Infinity this');
const JS_BUILTINS = toMap(
  'window document console Math JSON Promise Array Object String Number Boolean Date Map Set RegExp Error ' +
  'fetch setTimeout setInterval clearTimeout clearInterval localStorage sessionStorage location history navigator'
);

const CSS_RE = new RegExp(
  [
    '\\/\\*[\\s\\S]*?(?:\\*\\/|$)',                 // comment
    '"(?:\\\\.|[^"\\\\\\n])*"?',                    // "string"
    "'(?:\\\\.|[^'\\\\\\n])*'?",                    // 'string'
    '[{}]',                                         // braces
    '@[\\w-]+',                                     // at-rule
    '#[0-9a-fA-F]{3,8}\\b',                         // hex color (or id selector)
    '[.#][A-Za-z_-][-\\w]*',                        // .class / #id
    '[-+]?(?:\\d*\\.)?\\d+(?:%|[a-zA-Z]+)?',        // number + unit
    '[-\\w]+'                                       // identifier
  ].join('|'),
  'g'
);

const JS_RE = new RegExp(
  [
    '\\/\\/[^\\n]*',                                // line comment
    '\\/\\*[\\s\\S]*?(?:\\*\\/|$)',                 // block comment
    '"(?:\\\\.|[^"\\\\\\n])*"?',                    // "string"
    "'(?:\\\\.|[^'\\\\\\n])*'?",                    // 'string'
    '`(?:\\\\[\\s\\S]|[^`\\\\])*`?',                // `template`
    '\\b0[xX][0-9a-fA-F]+\\b',                      // hex number
    '\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b',     // number
    '[A-Za-z_$][\\w$]*'                             // identifier
  ].join('|'),
  'g'
);

const CALL_RE = /^\s*\(/;
const DECLARATION_RE = /^\s*:([^;{}]*)([;{}]?)/;

export function tokenize(source: string, language: HighlightLanguage): IToken[] {
  return language === 'css' ? tokenizeCss(source) : tokenizeJs(source);
}

function tokenizeCss(src: string): IToken[] {
  const tokens: IToken[] = [];
  const re = new RegExp(CSS_RE.source, 'g');
  let depth = 0;
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(src)) !== null) {
    const text = m[0];
    if (text.length === 0) { re.lastIndex++; continue; }
    if (m.index > last) { tokens.push({ type: 'plain', text: src.slice(last, m.index) }); }
    last = m.index + text.length;

    const first = text.charAt(0);
    let type: TokenType = 'plain';

    if (text.indexOf('/*') === 0) {
      type = 'comment';
    } else if (first === '"' || first === "'") {
      type = 'string';
    } else if (first === '{') {
      depth++;
    } else if (first === '}') {
      depth = Math.max(0, depth - 1);
    } else if (first === '@') {
      type = 'atrule';
    } else if (first === '#' && /^#[0-9a-fA-F]{3,8}$/.test(text)) {
      type = depth > 0 ? 'color' : 'selector';
    } else if (first === '.' || first === '#') {
      type = 'selector';
    } else if (/^[-+]?(?:\d*\.)?\d/.test(text)) {
      type = 'number';
    } else {
      const rest = src.substr(last, 2000);
      const decl = DECLARATION_RE.exec(rest);
      if (depth > 0 && decl && decl[2] !== '{') {
        type = 'property';
      } else if (CALL_RE.test(rest)) {
        type = 'function';
      } else if (depth === 0) {
        type = 'selector';
      }
    }
    tokens.push({ type, text });
  }
  if (last < src.length) { tokens.push({ type: 'plain', text: src.slice(last) }); }
  return tokens;
}

function tokenizeJs(src: string): IToken[] {
  const tokens: IToken[] = [];
  const re = new RegExp(JS_RE.source, 'g');
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(src)) !== null) {
    const text = m[0];
    if (text.length === 0) { re.lastIndex++; continue; }
    if (m.index > last) { tokens.push({ type: 'plain', text: src.slice(last, m.index) }); }
    last = m.index + text.length;

    const first = text.charAt(0);
    let type: TokenType = 'plain';

    if (text.indexOf('//') === 0 || text.indexOf('/*') === 0) {
      type = 'comment';
    } else if (first === '"' || first === "'" || first === '`') {
      type = 'string';
    } else if (/^\d/.test(text)) {
      type = 'number';
    } else if (has(JS_KEYWORDS, text)) {
      type = 'keyword';
    } else if (has(JS_LITERALS, text)) {
      type = 'literal';
    } else if (has(JS_BUILTINS, text)) {
      type = 'builtin';
    } else if (CALL_RE.test(src.substr(last, 50))) {
      type = 'function';
    }
    tokens.push({ type, text });
  }
  if (last < src.length) { tokens.push({ type: 'plain', text: src.slice(last) }); }
  return tokens;
}
