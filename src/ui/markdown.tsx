/* global DOMParser -- a DOM type the lint globals do not list */
import React, { useMemo } from 'react';
import { cn } from '../lib/utils';
import {
  parseMarkdown,
  safeMarkdownUrl,
  type MarkdownBlock,
  type MarkdownInline,
} from '../lib/markdown.shared';

/**
 * Markdown: prose from Markdown source.
 *
 * One interface on both platforms (the React Native twin in
 * `@sudobility/components-rn` takes the same props); both parse with the
 * package's own parser (`lib/markdown.shared.ts`, no dependency).
 *
 * - **Web (this file):** semantic elements (`p`, `h1`…, `ul`, `pre`,
 *   `table`, `a`, `img` …) inside a container carrying Tailwind typography
 *   classes (`prose`, `dark:prose-invert`): the consuming app's Tailwind
 *   build needs `@tailwindcss/typography` for them to mean anything. The
 *   output is React elements, never `innerHTML`. Link and image URLs are
 *   limited to `http(s)`, `mailto`, `tel`, relative ones and image data
 *   URLs. Raw HTML in the source is shown as text, unless `allowHtml` (the
 *   default of the `article` variant): then it is parsed by the browser's
 *   `DOMParser` and rebuilt from an allow-list of elements and attributes
 *   (no scripts, event handlers, frames or forms). Without a `DOMParser`
 *   (server rendering) raw HTML is shown as text.
 * - **React Native:** drawn with the package's `Text`, `Box`, `Image` and
 *   `Pressable` in the theme's colours. Raw HTML is always shown as text
 *   (`allowHtml` is ignored).
 *
 * Variants: `comment` (a posted comment: tight paragraphs), `preview` (a
 * composer's preview), `article` (long-form writing of the app's own).
 *
 * @example
 * ```tsx
 * <Markdown variant="comment">{comment.content}</Markdown>
 * ```
 */
export interface MarkdownProps {
  /** Markdown source. */
  children: string;
  /**
   * `comment`: a posted comment (tight paragraphs); `preview`: the composer's
   * preview; `article`: a long-form article of the app's own writings.
   */
  variant?: 'comment' | 'preview' | 'article';
  /**
   * Render raw HTML in the source (sanitised) instead of showing it as
   * text. Default: only for `article`. Leave it off for user content.
   * React Native ignores it: raw HTML is always shown as text there.
   */
  allowHtml?: boolean;
  /**
   * Called with a link's URL when it is pressed, instead of opening it
   * (web: the browser's navigation; React Native: `openUrl`).
   */
  onLinkPress?: (href: string) => void;
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

const PROSE = 'prose prose-sm dark:prose-invert max-w-none';
const VARIANT_CLASS = {
  comment: `${PROSE} [&>p]:my-1`,
  preview: PROSE,
  article:
    'prose prose-base lg:prose-lg dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3 prose-p:my-4 prose-ul:my-4 prose-hr:my-10',
} as const;

type LinkPress = ((href: string) => void) | undefined;

function linkClick(href: string | undefined, onLinkPress: LinkPress) {
  if (!href || !onLinkPress) return undefined;
  return (event: React.MouseEvent) => {
    event.preventDefault();
    onLinkPress(href);
  };
}

// --- The tree as elements (raw HTML as text) --------------------------------

function inlines(
  nodes: MarkdownInline[],
  onLinkPress: LinkPress
): React.ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'text':
        return node.text;
      case 'strong':
        return <strong key={i}>{inlines(node.children, onLinkPress)}</strong>;
      case 'em':
        return <em key={i}>{inlines(node.children, onLinkPress)}</em>;
      case 'del':
        return <del key={i}>{inlines(node.children, onLinkPress)}</del>;
      case 'code':
        return <code key={i}>{node.text}</code>;
      case 'br':
        return <br key={i} />;
      case 'link': {
        const href = safeMarkdownUrl(node.href);
        return (
          <a
            key={i}
            href={href}
            title={node.title}
            onClick={linkClick(href, onLinkPress)}
          >
            {inlines(node.children, onLinkPress)}
          </a>
        );
      }
      case 'image': {
        const src = safeMarkdownUrl(node.src, 'image');
        return src ? (
          <img key={i} src={src} alt={node.alt} title={node.title} />
        ) : (
          node.alt
        );
      }
      default:
        return node.raw;
    }
  });
}

function blocks(
  nodes: MarkdownBlock[],
  onLinkPress: LinkPress,
  tight = false
): React.ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'heading': {
        const Heading = `h${Math.min(Math.max(node.depth, 1), 6)}` as 'h1';
        return <Heading key={i}>{inlines(node.children, onLinkPress)}</Heading>;
      }
      case 'paragraph':
        return tight ? (
          <React.Fragment key={i}>
            {inlines(node.children, onLinkPress)}
          </React.Fragment>
        ) : (
          <p key={i}>{inlines(node.children, onLinkPress)}</p>
        );
      case 'code':
        return (
          <pre key={i}>
            <code className={node.lang ? `language-${node.lang}` : undefined}>
              {node.text}
            </code>
          </pre>
        );
      case 'blockquote':
        return (
          <blockquote key={i}>{blocks(node.children, onLinkPress)}</blockquote>
        );
      case 'list': {
        const items = node.items.map((item, n) => (
          <li key={n}>
            {item.checked !== undefined && (
              <>
                <input
                  type='checkbox'
                  disabled
                  checked={item.checked}
                  readOnly
                />{' '}
              </>
            )}
            {blocks(item.children, onLinkPress, node.tight)}
          </li>
        ));
        return node.ordered ? (
          <ol key={i} start={node.start !== 1 ? node.start : undefined}>
            {items}
          </ol>
        ) : (
          <ul key={i}>{items}</ul>
        );
      }
      case 'hr':
        return <hr key={i} />;
      case 'table': {
        const cellStyle = (c: number): React.CSSProperties | undefined =>
          node.align[c] ? { textAlign: node.align[c]! } : undefined;
        return (
          <table key={i}>
            <thead>
              <tr>
                {node.header.map((cell, c) => (
                  <th key={c} style={cellStyle(c)}>
                    {inlines(cell, onLinkPress)}
                  </th>
                ))}
              </tr>
            </thead>
            {node.rows.length > 0 && (
              <tbody>
                {node.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} style={cellStyle(c)}>
                        {inlines(cell, onLinkPress)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        );
      }
      default:
        return <p key={i}>{node.raw}</p>;
    }
  });
}

// --- With raw HTML: the tree as an HTML string, parsed by the browser and
// rebuilt as elements from an allow-list ------------------------------------

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const attribute = (name: string, value: string | undefined) =>
  value === undefined ? '' : ` ${name}="${escapeHtml(value)}"`;

function inlineHtml(nodes: MarkdownInline[]): string {
  return nodes
    .map(node => {
      switch (node.type) {
        case 'text':
          return escapeHtml(node.text);
        case 'strong':
        case 'em':
        case 'del':
          return `<${node.type}>${inlineHtml(node.children)}</${node.type}>`;
        case 'code':
          return `<code>${escapeHtml(node.text)}</code>`;
        case 'br':
          return '<br>';
        case 'link':
          return `<a${attribute('href', node.href)}${attribute('title', node.title)}>${inlineHtml(node.children)}</a>`;
        case 'image':
          return `<img${attribute('src', node.src)}${attribute('alt', node.alt)}${attribute('title', node.title)}>`;
        default:
          return node.raw;
      }
    })
    .join('');
}

function blockHtml(nodes: MarkdownBlock[], tight = false): string {
  return nodes
    .map(node => {
      switch (node.type) {
        case 'heading': {
          const tag = `h${Math.min(Math.max(node.depth, 1), 6)}`;
          return `<${tag}>${inlineHtml(node.children)}</${tag}>`;
        }
        case 'paragraph':
          return tight
            ? inlineHtml(node.children)
            : `<p>${inlineHtml(node.children)}</p>`;
        case 'code':
          return `<pre><code${attribute('class', node.lang ? `language-${node.lang}` : undefined)}>${escapeHtml(node.text)}</code></pre>`;
        case 'blockquote':
          return `<blockquote>${blockHtml(node.children)}</blockquote>`;
        case 'list': {
          const items = node.items
            .map(item => {
              const box =
                item.checked === undefined
                  ? ''
                  : `<input type="checkbox" disabled${item.checked ? ' checked' : ''}> `;
              return `<li>${box}${blockHtml(item.children, node.tight)}</li>`;
            })
            .join('');
          return node.ordered
            ? `<ol${node.start !== 1 ? ` start="${node.start}"` : ''}>${items}</ol>`
            : `<ul>${items}</ul>`;
        }
        case 'hr':
          return '<hr>';
        case 'table': {
          const cells = (row: MarkdownInline[][], tag: string) =>
            row
              .map(
                (cell, c) =>
                  `<${tag}${attribute('align', node.align[c] ?? undefined)}>${inlineHtml(cell)}</${tag}>`
              )
              .join('');
          const body = node.rows
            .map(row => `<tr>${cells(row, 'td')}</tr>`)
            .join('');
          return `<table><thead><tr>${cells(node.header, 'th')}</tr></thead>${body ? `<tbody>${body}</tbody>` : ''}</table>`;
        }
        default:
          return node.raw;
      }
    })
    .join('\n');
}

const ALLOWED_TAGS = new Set(
  (
    'a abbr b bdi bdo blockquote br caption cite code col colgroup dd del ' +
    'details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ' +
    'input ins kbd li mark ol p pre q s samp small span strong sub summary ' +
    'sup table tbody td tfoot th thead tr u ul var wbr'
  ).split(' ')
);
// Removed with everything inside them; any other unknown element is
// replaced by its children.
const DROPPED_TAGS = new Set(
  (
    'script style iframe object embed template noscript svg math form ' +
    'button select textarea option audio video canvas link meta base ' +
    'head title frame frameset applet'
  ).split(' ')
);
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'col', 'wbr']);
// HTML attribute → React prop, for the attributes kept.
const ALLOWED_ATTRIBUTES: Record<string, string> = {
  href: 'href',
  src: 'src',
  alt: 'alt',
  title: 'title',
  class: 'className',
  id: 'id',
  lang: 'lang',
  dir: 'dir',
  align: 'align',
  width: 'width',
  height: 'height',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  start: 'start',
  target: 'target',
  rel: 'rel',
  open: 'open',
};

/** An element's inline style as a React style object (no `url(…)` values). */
function inlineStyle(element: Element): React.CSSProperties | undefined {
  const declared = (element as HTMLElement).style;
  if (!declared || !declared.length) return undefined;
  const out: Record<string, string> = {};
  for (let i = 0; i < declared.length; i++) {
    const name = declared.item(i);
    const value = declared.getPropertyValue(name);
    if (!name || !value || /url\s*\(|expression\s*\(|@import/i.test(value))
      continue;
    if (name === 'position' || name.startsWith('--')) continue;
    out[name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = value;
  }
  return Object.keys(out).length ? (out as React.CSSProperties) : undefined;
}

function sanitised(
  node: Node,
  key: number,
  onLinkPress: LinkPress
): React.ReactNode {
  if (node.nodeType === 3) return node.nodeValue;
  if (node.nodeType !== 1) return null;
  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (DROPPED_TAGS.has(tag)) return null;
  const children = Array.from(element.childNodes).map((child, i) =>
    sanitised(child, i, onLinkPress)
  );
  if (!ALLOWED_TAGS.has(tag))
    return <React.Fragment key={key}>{children}</React.Fragment>;

  const props: Record<string, unknown> = { key };
  if (tag === 'input') {
    // Only a task list's check box, and never an operable one.
    if ((element.getAttribute('type') ?? '').toLowerCase() !== 'checkbox')
      return null;
    props.type = 'checkbox';
    props.disabled = true;
    props.readOnly = true;
    props.checked = element.hasAttribute('checked');
    return React.createElement('input', props);
  }
  for (const attr of Array.from(element.attributes)) {
    const name = attr.name.toLowerCase();
    const prop = ALLOWED_ATTRIBUTES[name];
    if (!prop) continue;
    if (name === 'href') {
      if (tag !== 'a') continue;
      const href = safeMarkdownUrl(attr.value);
      if (href === undefined) continue;
      props.href = href;
      props.onClick = linkClick(href, onLinkPress);
    } else if (name === 'src') {
      if (tag !== 'img') continue;
      const src = safeMarkdownUrl(attr.value, 'image');
      if (src === undefined) continue;
      props.src = src;
    } else if (name === 'open') props.open = true;
    else if (name === 'colspan' || name === 'rowspan' || name === 'start') {
      const number = parseInt(attr.value, 10);
      if (!Number.isNaN(number)) props[prop] = number;
    } else props[prop] = attr.value;
  }
  // A new window never gets a handle on this one.
  if (tag === 'a' && props.target === '_blank')
    props.rel = 'noopener noreferrer';
  const style = inlineStyle(element);
  if (style) props.style = style;
  return VOID_TAGS.has(tag)
    ? React.createElement(tag, props)
    : React.createElement(tag, props, ...children);
}

function withHtml(
  tree: MarkdownBlock[],
  onLinkPress: LinkPress
): React.ReactNode[] | undefined {
  if (typeof DOMParser === 'undefined') return undefined;
  const parsed = new DOMParser().parseFromString(
    `<!DOCTYPE html><html><body>${blockHtml(tree)}</body></html>`,
    'text/html'
  );
  return Array.from(parsed.body.childNodes).map((child, i) =>
    sanitised(child, i, onLinkPress)
  );
}

export const Markdown: React.FC<MarkdownProps> = ({
  children,
  variant = 'comment',
  allowHtml,
  onLinkPress,
  className,
  testID,
}) => {
  const html = allowHtml ?? variant === 'article';
  const tree = useMemo(() => parseMarkdown(children), [children]);
  const content = useMemo(
    () =>
      (html ? withHtml(tree, onLinkPress) : undefined) ??
      blocks(tree, onLinkPress),
    [tree, html, onLinkPress]
  );
  const Container = variant === 'article' ? 'article' : 'div';
  return (
    <Container
      className={cn(VARIANT_CLASS[variant], className)}
      data-testid={testID}
    >
      {content}
    </Container>
  );
};
Markdown.displayName = 'Markdown';
