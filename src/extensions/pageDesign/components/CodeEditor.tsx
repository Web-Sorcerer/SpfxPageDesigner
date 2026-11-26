import * as React from 'react';
import { mergeStyleSets } from '@fluentui/react';
import { HighlightLanguage, TokenType, tokenize } from './highlighter';

export interface ICodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Language used for syntax highlighting. */
  highlight: HighlightLanguage;
  ariaLabel?: string;
  height?: string;
}

const FONT = {
  fontFamily: 'Consolas, "Cascadia Mono", "Courier New", monospace',
  fontSize: '13px',
  lineHeight: '20px',
  letterSpacing: 'normal',
  whiteSpace: 'pre' as const
};
const PAD = 8;

const classes = mergeStyleSets({
  root: {
    display: 'flex',
    border: '1px solid #8a8886',
    borderRadius: 2,
    background: '#ffffff',
    overflow: 'hidden',
    minHeight: 320,
    selectors: { ':focus-within': { borderColor: '#0078d4', boxShadow: '0 0 0 1px #0078d4' } }
  },
  gutter: {
    position: 'relative',
    flexShrink: 0,
    overflow: 'hidden',
    background: '#f3f2f1',
    borderRight: '1px solid #e1dfdd',
    color: '#8a8886',
    userSelect: 'none'
  },
  gutterInner: {
    ...FONT,
    margin: 0,
    padding: PAD,
    textAlign: 'right'
  },
  area: { position: 'relative', flex: 1, minWidth: 0 },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', pointerEvents: 'none' },
  highlighted: { ...FONT, margin: 0, padding: PAD, color: '#201f1e', willChange: 'transform' },
  textarea: {
    ...FONT,
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    margin: 0,
    padding: PAD,
    border: 0,
    outline: 'none',
    resize: 'none',
    overflow: 'auto',
    background: 'transparent',
    color: 'transparent',
    caretColor: '#201f1e'
  },
  comment: { color: '#008000', fontStyle: 'italic' },
  string: { color: '#a31515' },
  keyword: { color: '#0000ff' },
  literal: { color: '#0000ff' },
  builtin: { color: '#267f99' },
  number: { color: '#098658' },
  function: { color: '#795e26' },
  property: { color: '#e50000' },
  selector: { color: '#800000' },
  atrule: { color: '#af00db' },
  color: { color: '#098658' }
});

export const CodeEditor: React.FC<ICodeEditorProps> = (props) => {
  const { value, onChange, highlight, ariaLabel, height } = props;
  const areaRef = React.useRef<HTMLTextAreaElement>(null);
  const layerRef = React.useRef<HTMLPreElement>(null);
  const gutterRef = React.useRef<HTMLPreElement>(null);
  const pendingCaret = React.useRef<number | undefined>(undefined);

  const tokens = React.useMemo(() => tokenize(value, highlight), [value, highlight]);

  const lineCount = React.useMemo(() => value.split('\n').length, [value]);
  const lineNumbers = React.useMemo(() => {
    const lines: number[] = [];
    for (let i = 1; i <= lineCount; i++) { lines.push(i); }
    return lines.join('\n');
  }, [lineCount]);
  const digits = Math.max(2, String(lineCount).length);

  // Keeps highlight layer and line numbers aligned with the textarea scroll position.
  const syncScroll = React.useCallback((): void => {
    const ta = areaRef.current;
    if (!ta) { return; }
    if (layerRef.current) {
      layerRef.current.style.transform = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`;
    }
    if (gutterRef.current) {
      gutterRef.current.style.transform = `translateY(${-ta.scrollTop}px)`;
    }
  }, []);

  React.useLayoutEffect(() => {
    const ta = areaRef.current;
    if (ta && pendingCaret.current !== undefined) {
      ta.selectionStart = ta.selectionEnd = pendingCaret.current;
      pendingCaret.current = undefined;
    }
    syncScroll();
  });

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    // Tab inserts two spaces; Shift+Tab still moves focus out of the editor.
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      pendingCaret.current = start + 2;
      onChange(value.slice(0, start) + '  ' + value.slice(end));
    }
  };

  return (
    <div className={classes.root} style={{ height: height || '60vh' }}>
      <div className={classes.gutter} style={{ width: `calc(${digits}ch + ${PAD * 2 + 4}px)` }} aria-hidden="true">
        <pre ref={gutterRef} className={classes.gutterInner}>{lineNumbers}</pre>
      </div>
      <div className={classes.area}>
        <div className={classes.layer} aria-hidden="true">
          <pre ref={layerRef} className={classes.highlighted}>
            {tokens.map((t, i) => (
              <span key={i} className={t.type === 'plain' ? undefined : classes[t.type as Exclude<TokenType, 'plain'>]}>
                {t.text}
              </span>
            ))}
            {'\n'}
          </pre>
        </div>
        <textarea
          ref={areaRef}
          className={classes.textarea}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-label={ariaLabel}
        />
      </div>
    </div>
  );
};
