import type * as Monaco from 'monaco-editor';

export const MONACO_THEME = 'codetracer';

const theme: Monaco.editor.IStandaloneThemeData = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '66665a', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'b52d00' },
    { token: 'keyword.operator', foreground: 'b52d00' },
    { token: 'string', foreground: '0f6b4f' },
    { token: 'number', foreground: '7a3ea0' },
    { token: 'type', foreground: '8a4b08' },
    { token: 'type.identifier', foreground: '8a4b08' },
    { token: 'function', foreground: '1f5a8a' },
    { token: 'variable', foreground: '211c1a' },
  ],
  colors: {
    'editor.background': '#fafaf6',
    'editor.foreground': '#211c1a',
    'editorCursor.foreground': '#f43e01',
    'editor.lineHighlightBackground': '#f0f0e8',
    'editorLineNumber.foreground': '#7d7d70',
    'editorLineNumber.activeForeground': '#c23000',
    'editor.selectionBackground': '#ffd0bd',
    'editor.inactiveSelectionBackground': '#f3e2d8',
    'editorIndentGuide.background1': '#e4e4d9',
    'editorIndentGuide.activeBackground1': '#cecebf',
    // Replace Monaco's pale rainbow brackets
    'editorBracketHighlight.foreground1': '#211c1a',
    'editorBracketHighlight.foreground2': '#8a4b08',
    'editorBracketHighlight.foreground3': '#1f5a8a',
    'editorBracketMatch.background': '#ffe0d2',
    'editorBracketMatch.border': '#f43e01',
  },
};

export function registerMonacoTheme(monaco: typeof Monaco) {
  monaco.editor.defineTheme(MONACO_THEME, theme);
}
