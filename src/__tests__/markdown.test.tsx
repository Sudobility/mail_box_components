import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Markdown } from '../ui/markdown';
import {
  decodeMarkdownEntities,
  markdownText,
  parseMarkdown,
  parseMarkdownInline,
  safeMarkdownUrl,
} from '../lib/markdown.shared';

describe('parseMarkdown', () => {
  it('parses headings, paragraphs and breaks', () => {
    expect(
      parseMarkdown('# One\n\nTwo\n===\n\nThree\n---\n\na  \nb\nc\n\n***')
    ).toEqual([
      { type: 'heading', depth: 1, children: [{ type: 'text', text: 'One' }] },
      { type: 'heading', depth: 1, children: [{ type: 'text', text: 'Two' }] },
      {
        type: 'heading',
        depth: 2,
        children: [{ type: 'text', text: 'Three' }],
      },
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'a' },
          { type: 'br' },
          { type: 'text', text: 'b\nc' },
        ],
      },
      { type: 'hr' },
    ]);
  });

  it('parses emphasis, strong, strikethrough and code spans', () => {
    expect(
      parseMarkdownInline('a **b *c* d** _e_ ~~f~~ `g*h*` ***i***')
    ).toEqual([
      { type: 'text', text: 'a ' },
      {
        type: 'strong',
        children: [
          { type: 'text', text: 'b ' },
          { type: 'em', children: [{ type: 'text', text: 'c' }] },
          { type: 'text', text: ' d' },
        ],
      },
      { type: 'text', text: ' ' },
      { type: 'em', children: [{ type: 'text', text: 'e' }] },
      { type: 'text', text: ' ' },
      { type: 'del', children: [{ type: 'text', text: 'f' }] },
      { type: 'text', text: ' ' },
      { type: 'code', text: 'g*h*' },
      { type: 'text', text: ' ' },
      {
        type: 'em',
        children: [{ type: 'strong', children: [{ type: 'text', text: 'i' }] }],
      },
    ]);
  });

  it('leaves unmatched markers, snake_case and escapes as text', () => {
    expect(
      markdownText(parseMarkdownInline('2 * 3 snake_case_name \\*x\\*'))
    ).toBe('2 * 3 snake_case_name *x*');
    expect(parseMarkdownInline('snake_case_name')).toEqual([
      { type: 'text', text: 'snake_case_name' },
    ]);
    expect(parseMarkdownInline('*a **b** c*')).toEqual([
      {
        type: 'em',
        children: [
          { type: 'text', text: 'a ' },
          { type: 'strong', children: [{ type: 'text', text: 'b' }] },
          { type: 'text', text: ' c' },
        ],
      },
    ]);
  });

  it('parses links, images, autolinks and references', () => {
    const [paragraph] = parseMarkdown(
      '[a](https://a.example "T") ![alt *x*](/i.png) <https://b.example> https://c.example/x. [ref] [text][REF]\n\n[ref]: https://r.example "R"'
    );
    expect(paragraph).toEqual({
      type: 'paragraph',
      children: [
        {
          type: 'link',
          href: 'https://a.example',
          title: 'T',
          children: [{ type: 'text', text: 'a' }],
        },
        { type: 'text', text: ' ' },
        { type: 'image', src: '/i.png', alt: 'alt x' },
        { type: 'text', text: ' ' },
        {
          type: 'link',
          href: 'https://b.example',
          children: [{ type: 'text', text: 'https://b.example' }],
        },
        { type: 'text', text: ' ' },
        {
          type: 'link',
          href: 'https://c.example/x',
          children: [{ type: 'text', text: 'https://c.example/x' }],
        },
        { type: 'text', text: '. ' },
        {
          type: 'link',
          href: 'https://r.example',
          title: 'R',
          children: [{ type: 'text', text: 'ref' }],
        },
        { type: 'text', text: ' ' },
        {
          type: 'link',
          href: 'https://r.example',
          title: 'R',
          children: [{ type: 'text', text: 'text' }],
        },
      ],
    });
  });

  it('parses fenced and indented code without touching the content', () => {
    expect(
      parseMarkdown(
        '```ts\nconst a = "*x*";\n\n# no\n```\n\n    indented\n      more'
      )
    ).toEqual([
      { type: 'code', lang: 'ts', text: 'const a = "*x*";\n\n# no' },
      { type: 'code', text: 'indented\n  more' },
    ]);
  });

  it('parses nested, ordered and task lists', () => {
    const [list, ordered, tasks] = parseMarkdown(
      '- a\n- b\n  - c\n\n3. x\n4. y\n\n* [ ] todo\n* [x] done'
    );
    expect(list).toEqual({
      type: 'list',
      ordered: false,
      start: 1,
      tight: true,
      items: [
        {
          children: [
            { type: 'paragraph', children: [{ type: 'text', text: 'a' }] },
          ],
        },
        {
          children: [
            { type: 'paragraph', children: [{ type: 'text', text: 'b' }] },
            {
              type: 'list',
              ordered: false,
              start: 1,
              tight: true,
              items: [
                {
                  children: [
                    {
                      type: 'paragraph',
                      children: [{ type: 'text', text: 'c' }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(ordered).toMatchObject({ type: 'list', ordered: true, start: 3 });
    expect(tasks).toMatchObject({
      type: 'list',
      items: [{ checked: false }, { checked: true }],
    });
  });

  it('marks a list with blank lines between items as loose', () => {
    expect(parseMarkdown('- a\n\n- b')[0]).toMatchObject({
      type: 'list',
      tight: false,
      items: [{}, {}],
    });
  });

  it('parses block quotes and tables', () => {
    const [quote, table] = parseMarkdown(
      '> quoted\n> **more**\n\n| A | B |\n|:--|--:|\n| 1 | `x|y` |\n| 2 |'
    );
    expect(quote).toMatchObject({
      type: 'blockquote',
      children: [{ type: 'paragraph' }],
    });
    expect(table).toEqual({
      type: 'table',
      align: ['left', 'right'],
      header: [[{ type: 'text', text: 'A' }], [{ type: 'text', text: 'B' }]],
      rows: [
        [[{ type: 'text', text: '1' }], [{ type: 'code', text: 'x|y' }]],
        [[{ type: 'text', text: '2' }], []],
      ],
    });
  });

  it('keeps raw HTML as html nodes', () => {
    expect(parseMarkdown('<div class="x">\nhi\n</div>\n\na <b>c</b>')).toEqual([
      { type: 'html', raw: '<div class="x">\nhi\n</div>' },
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'a ' },
          { type: 'html', raw: '<b>' },
          { type: 'text', text: 'c' },
          { type: 'html', raw: '</b>' },
        ],
      },
    ]);
  });

  it('decodes character references and vets URLs', () => {
    expect(decodeMarkdownEntities('&amp; &lt; &#39; &#x41; &nope;')).toBe(
      "& < ' A &nope;"
    );
    expect(safeMarkdownUrl('https://a.example')).toBe('https://a.example');
    expect(safeMarkdownUrl('/path#x')).toBe('/path#x');
    expect(safeMarkdownUrl('mailto:a@b.c')).toBe('mailto:a@b.c');
    expect(safeMarkdownUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeMarkdownUrl(' java\nscript:alert(1)')).toBeUndefined();
    expect(safeMarkdownUrl('data:text/html,x')).toBeUndefined();
    expect(safeMarkdownUrl('data:image/png;base64,AAAA', 'image')).toBe(
      'data:image/png;base64,AAAA'
    );
    expect(safeMarkdownUrl('mailto:a@b.c', 'image')).toBeUndefined();
  });
});

describe('Markdown', () => {
  it('renders prose elements in a comment container', () => {
    const { container } = render(
      <Markdown testID='md'>
        {'# Title\n\nHello **bold** and `code`.\n\n- one\n- two\n\n> quote'}
      </Markdown>
    );
    const root = screen.getByTestId('md');
    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe(
      'prose prose-sm dark:prose-invert max-w-none [&>p]:my-1'
    );
    expect(container.querySelector('h1')?.textContent).toBe('Title');
    expect(container.querySelector('p strong')?.textContent).toBe('bold');
    expect(container.querySelector('p code')?.textContent).toBe('code');
    expect(container.querySelectorAll('ul > li')).toHaveLength(2);
    // A tight list's items hold their text directly.
    expect(container.querySelector('li p')).toBeNull();
    expect(container.querySelector('blockquote p')?.textContent).toBe('quote');
  });

  it('uses the preview and article containers', () => {
    const { rerender } = render(
      <Markdown variant='preview' testID='md' className='extra'>
        hi
      </Markdown>
    );
    expect(screen.getByTestId('md').className).toBe(
      'prose prose-sm dark:prose-invert max-w-none extra'
    );
    rerender(
      <Markdown variant='article' testID='md'>
        hi
      </Markdown>
    );
    const article = screen.getByTestId('md');
    expect(article.tagName).toBe('ARTICLE');
    expect(article.className).toContain('prose-base');
    expect(article.className).toContain('prose-hr:my-10');
  });

  it('renders code blocks, tables, images and task lists', () => {
    const { container } = render(
      <Markdown>
        {
          '```js\nlet a = 1 < 2;\n```\n\n| A | B |\n|---|:-:|\n| 1 | 2 |\n\n![pic](https://x.example/p.png "T")\n\n- [x] done'
        }
      </Markdown>
    );
    const code = container.querySelector('pre > code');
    expect(code?.textContent).toBe('let a = 1 < 2;');
    expect(code?.className).toBe('language-js');
    expect(container.querySelectorAll('thead th')).toHaveLength(2);
    expect(
      (container.querySelectorAll('tbody td')[1] as HTMLElement).style.textAlign
    ).toBe('center');
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://x.example/p.png');
    expect(img?.getAttribute('alt')).toBe('pic');
    expect(img?.getAttribute('title')).toBe('T');
    const box = container.querySelector('li input') as HTMLInputElement;
    expect(box.checked).toBe(true);
    expect(box.disabled).toBe(true);
  });

  it('links navigate by default and call onLinkPress when given', () => {
    const onLinkPress = vi.fn();
    const { rerender } = render(
      <Markdown>{'[go](https://a.example)'}</Markdown>
    );
    expect(screen.getByText('go').getAttribute('href')).toBe(
      'https://a.example'
    );
    rerender(
      <Markdown onLinkPress={onLinkPress}>{'[go](https://a.example)'}</Markdown>
    );
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(screen.getByText('go'), event);
    expect(event.defaultPrevented).toBe(true);
    expect(onLinkPress).toHaveBeenCalledWith('https://a.example');
  });

  it('drops unsafe URLs', () => {
    const { container } = render(
      <Markdown>
        {'[x](javascript:alert(1)) ![y](javascript:alert(2))'}
      </Markdown>
    );
    expect(container.querySelector('a')?.hasAttribute('href')).toBe(false);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('y');
  });

  it('shows raw HTML as text in user content', () => {
    const { container } = render(
      <Markdown variant='comment'>
        {'<div onclick="x()">hi</div>\n\na <b>c</b> <script>alert(1)</script>'}
      </Markdown>
    );
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onclick]')).toBeNull();
    expect(container.textContent).toContain('<div onclick="x()">hi</div>');
    expect(container.textContent).toContain('<b>c</b>');
  });

  it('renders sanitised HTML in an article', () => {
    const { container } = render(
      <Markdown variant='article'>
        {[
          '## Head',
          '',
          '<div class="note" onclick="x()" style="color: red; background: url(javascript:1)">',
          '<p>Note <sup>1</sup></p>',
          '<script>alert(1)</script>',
          '<iframe src="https://x.example"></iframe>',
          '<custom-tag>kept text</custom-tag>',
          '</div>',
          '',
          'Text with <mark>mark</mark>, <a href="javascript:alert(1)" target="_blank">bad</a> and <img src="x.png" onerror="alert(1)">.',
        ].join('\n')}
      </Markdown>
    );
    expect(container.querySelector('h2')?.textContent).toBe('Head');
    const note = container.querySelector('div.note') as HTMLElement;
    expect(note).not.toBeNull();
    expect(note.hasAttribute('onclick')).toBe(false);
    expect(note.style.color).toBe('red');
    expect(note.getAttribute('style')).not.toContain('url');
    expect(note.querySelector('sup')?.textContent).toBe('1');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('custom-tag')).toBeNull();
    expect(note.textContent).toContain('kept text');
    expect(note.textContent).not.toContain('alert');
    expect(container.querySelector('mark')?.textContent).toBe('mark');
    const bad = screen.getByText('bad');
    expect(bad.hasAttribute('href')).toBe(false);
    expect(bad.getAttribute('rel')).toBe('noopener noreferrer');
    const img = container.querySelector('img') as HTMLElement;
    expect(img.getAttribute('src')).toBe('x.png');
    expect(img.hasAttribute('onerror')).toBe(false);
  });

  it('allowHtml overrides the variant default', () => {
    const { container, rerender } = render(
      <Markdown variant='article' allowHtml={false}>
        {'a <b>c</b>'}
      </Markdown>
    );
    expect(container.querySelector('b')).toBeNull();
    rerender(
      <Markdown variant='comment' allowHtml>
        {'a <b>c</b>'}
      </Markdown>
    );
    expect(container.querySelector('b')?.textContent).toBe('c');
  });
});
