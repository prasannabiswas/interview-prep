import type { ComponentProps } from 'react';
import { CopyButton } from './copy-button';

const LANGUAGE_LABEL: Record<string, string> = {
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  cpp: 'C++',
  'c++': 'C++',
  css: 'CSS',
  scss: 'SCSS',
  html: 'HTML',
  json: 'JSON',
  java: 'Java',
  py: 'Python',
  python: 'Python',
  sql: 'SQL',
  xml: 'XML',
  yaml: 'YAML',
  yml: 'YAML',
  properties: 'Properties',
  kotlin: 'Kotlin',
  bash: 'Shell',
  sh: 'Shell',
  plaintext: 'Output',
  text: 'Output',
  txt: 'Output',
};

type CodeBlockProps = ComponentProps<'pre'> & {
  'data-raw'?: string;
  'data-title'?: string;
  'data-language'?: string;
};

export function CodeBlock({
  children,
  'data-raw': raw,
  'data-title': title,
  'data-language': language,
  style: _style,
  ...rest
}: CodeBlockProps) {
  const label = title ?? (language ? (LANGUAGE_LABEL[language] ?? language) : 'Code');

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-code">
      <div className="flex h-10 items-center justify-between border-b border-border pr-1 pl-4">
        <span className="font-mono text-xs text-muted-foreground">{label}</span>
        {raw ? <CopyButton text={raw} /> : null}
      </div>
      <pre {...rest} className="scrollbar-thin overflow-x-auto py-4 text-code-foreground">
        {children}
      </pre>
    </div>
  );
}
