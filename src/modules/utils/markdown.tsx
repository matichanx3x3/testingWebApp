import React from 'react';
import { sanitizeHref } from './safe-url';

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-medium" style={{ color: 'var(--wh-text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 text-[0.9em]"
          style={{
            fontFamily: 'var(--wh-font-mono)',
            backgroundColor: 'var(--wh-surface)',
            borderRadius: '4px',
            color: 'var(--wh-text-primary)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const safeUrl = sanitizeHref(linkMatch[2], '#');
      const isExternal = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
      return (
        <a
          key={key}
          href={safeUrl}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="underline underline-offset-4 transition-opacity hover:opacity-75"
          style={{ color: 'var(--wh-accent)' }}
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function renderEditorialMarkdown(source: string): React.ReactNode {
  if (!source || !source.trim()) return null;

  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trimStart().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      nodes.push(
        <pre
          key={`code-${nodes.length}`}
          className="my-5 overflow-x-auto p-4 text-sm leading-relaxed"
          style={{
            fontFamily: 'var(--wh-font-mono)',
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
            color: 'var(--wh-text-primary)',
          }}
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Headings (## and ###; # mapped to h2 to preserve page h1 hierarchy)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2].trim(), `h-${nodes.length}`);
      if (level <= 2) {
        nodes.push(
          <h2
            key={`h2-${nodes.length}`}
            className="mt-8 mb-3 text-2xl leading-snug tracking-tight"
          >
            {content}
          </h2>
        );
      } else {
        nodes.push(
          <h3
            key={`h3-${nodes.length}`}
            className="mt-6 mb-2 text-xl leading-snug"
          >
            {content}
          </h3>
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('> ')) {
        quoteLines.push(lines[i].trimStart().slice(2));
        i += 1;
      }
      nodes.push(
        <blockquote
          key={`quote-${nodes.length}`}
          className="my-5 border-l-2 pl-4 text-base leading-relaxed"
          style={{
            borderColor: 'var(--wh-accent)',
            color: 'var(--wh-text-secondary)',
          }}
        >
          {renderInline(quoteLines.join(' '), `q-${nodes.length}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ul
          key={`ul-${nodes.length}`}
          className="my-4 list-disc space-y-2 pl-6 text-base leading-relaxed"
          style={{ color: 'var(--wh-text-secondary)' }}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${nodes.length}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ol
          key={`ol-${nodes.length}`}
          className="my-4 list-decimal space-y-2 pl-6 text-base leading-relaxed"
          style={{ color: 'var(--wh-text-secondary)' }}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${nodes.length}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trimStart().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('> ') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    nodes.push(
      <p
        key={`p-${nodes.length}`}
        className="my-4 text-base leading-relaxed"
        style={{ color: 'var(--wh-text-secondary)' }}
      >
        {renderInline(paraLines.join(' '), `p-${nodes.length}`)}
      </p>
    );
  }

  return nodes;
}
