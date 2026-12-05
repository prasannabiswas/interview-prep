import type { Element, Root, RootContent } from 'hast';
import { MarkdownAsync } from 'react-markdown';
import rehypePrettyCode, { type Options as PrettyCodeOptions } from 'rehype-pretty-code';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import { CodeBlock } from './code-block';

const prettyCode: PrettyCodeOptions = {
  theme: { dark: 'night-owl', light: 'github-light' },
  keepBackground: false,
  bypassInlineCode: true,
  defaultLang: { block: 'plaintext' },
};

function textOf(node: Root | RootContent): string {
  if (node.type === 'text') return node.value;
  if ('children' in node) return node.children.map((child) => textOf(child)).join('');
  return '';
}

/** Runs after rehype-pretty-code: moves each block's title onto its <pre> and stores the raw text for the copy button. */
function rehypeCodeMeta() {
  const visit = (node: Root | Element) => {
    for (const child of node.children) {
      if (child.type !== 'element') continue;
      const pre =
        child.tagName === 'figure' ? child.children.find((c): c is Element => c.type === 'element' && c.tagName === 'pre') : undefined;
      if (!pre) {
        visit(child);
        continue;
      }
      const caption = child.children.find((c): c is Element => c.type === 'element' && c.tagName === 'figcaption');
      pre.properties.dataRaw = textOf(pre)
        .replace(/[ \t]+$/gm, '')
        .replace(/\n$/, '');
      if (caption) pre.properties.dataTitle = textOf(caption);
      child.children = [pre];
    }
  };
  return (tree: Root) => visit(tree);
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn('answer-prose', className)}>
      <MarkdownAsync
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypePrettyCode, prettyCode], rehypeCodeMeta]}
        components={{
          pre: ({ node: _node, ...props }) => <CodeBlock {...props} />,
          table: ({ node: _node, ...props }) => (
            <div className="scrollbar-thin overflow-x-auto">
              <table {...props} />
            </div>
          ),
        }}
      >
        {source}
      </MarkdownAsync>
    </div>
  );
}
