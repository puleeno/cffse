const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'hr',
  'div',
  'span',
]);

function escapeHtmlBasic(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim().toLowerCase();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  );
}

export function sanitizeRichHtml(input: string): string {
  if (!input) return '';

  // Browser environment: strict DOM sanitization
  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${input}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (!root) return '';

    const walk = (node: Node) => {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const el = child as Element;
          const tag = el.tagName.toLowerCase();
          if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
            el.remove();
            continue;
          }
          if (!ALLOWED_TAGS.has(tag)) {
            walk(el);
            while (el.firstChild) {
              node.insertBefore(el.firstChild, el);
            }
            el.remove();
            continue;
          }
          for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            if (name.startsWith('on') || name === 'style') {
              el.removeAttribute(attr.name);
              continue;
            }
            if (tag === 'a' && name === 'href') {
              if (!isSafeHref(attr.value)) {
                el.removeAttribute(attr.name);
              } else {
                el.setAttribute('rel', 'noopener noreferrer');
              }
              continue;
            }
            if (!(tag === 'a' && (name === 'target' || name === 'rel' || name === 'href'))) {
              el.removeAttribute(attr.name);
            }
          }
          walk(el);
        } else if (child.nodeType === Node.COMMENT_NODE) {
          child.remove();
        }
      }
    };

    walk(root);
    return root.innerHTML;
  }

  // Fallback for non-DOM environments
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

function inlineMarkdownToHtml(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
      const safe = isSafeHref(url) ? escapeHtmlBasic(url.trim()) : '#';
      return `<a href="${safe}" rel="noopener noreferrer">${label}</a>`;
    });
}

export function looksLikeHtml(value: string): boolean {
  return /<\/?(p|br|strong|b|em|i|u|s|del|h[1-6]|ul|ol|li|blockquote|pre|code|a|hr|div|span)(\s[^>]*)?>/i.test(
    value,
  );
}

export function markdownToHtml(input: string): string {
  if (!input.trim()) return '';
  const normalized = input.replace(/\r\n/g, '\n');

  // If the author pasted full HTML, preserve it safely
  if (looksLikeHtml(normalized) && !/^#{1,4}\s|^\s*[-*]\s|\*\*/m.test(normalized)) {
    return sanitizeRichHtml(normalized);
  }

  // Extract fenced code blocks first
  const codeBlocks: string[] = [];
  const withPlaceholders = normalized.replace(/```[^\n]*\n([\s\S]*?)```/g, (_m, code: string) => {
    const idx = codeBlocks.push(`<pre><code>${escapeHtmlBasic(code.replace(/\n$/, ''))}</code></pre>`) - 1;
    return `\n\n@@CODEBLOCK_${idx}@@\n\n`;
  });

  const blocks = withPlaceholders.split(/\n{2,}/);
  const out: string[] = [];

  for (const rawBlock of blocks) {
    const block = rawBlock.trim();
    if (!block) continue;

    const codeMatch = block.match(/^@@CODEBLOCK_(\d+)@@$/);
    if (codeMatch) {
      out.push(codeBlocks[Number(codeMatch[1])] ?? '');
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(block)) {
      out.push('<hr>');
      continue;
    }

    const headingMatch = block.match(/^(#{1,4})\s+([\s\S]+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${inlineMarkdownToHtml(headingMatch[2].replace(/\n/g, '<br>'))}</h${level}>`);
      continue;
    }

    if (block.split('\n').every((line) => line.trim().startsWith('>'))) {
      const inner = block
        .split('\n')
        .map((line) => line.trim().replace(/^>\s?/, ''))
        .join('<br>');
      out.push(`<blockquote>${inlineMarkdownToHtml(inner)}</blockquote>`);
      continue;
    }

    const lines = block.split('\n');
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      const items = lines
        .map((line) => `<li>${inlineMarkdownToHtml(line.replace(/^\s*[-*]\s+/, ''))}</li>`)
        .join('');
      out.push(`<ul>${items}</ul>`);
      continue;
    }

    if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
      const items = lines
        .map((line) => `<li>${inlineMarkdownToHtml(line.replace(/^\s*\d+\.\s+/, ''))}</li>`)
        .join('');
      out.push(`<ol>${items}</ol>`);
      continue;
    }

    if (looksLikeHtml(block)) {
      out.push(block);
    } else {
      out.push(`<p>${inlineMarkdownToHtml(block.replace(/\n/g, '<br>'))}</p>`);
    }
  }

  return sanitizeRichHtml(out.join('\n'));
}

export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return '';
  let md = html
    .replace(/\r\n/g, '\n')
    .replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_m, code: string) => {
      return `\n\n\`\`\`\n${code.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')}\n\`\`\`\n\n`;
    })
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n')
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n')
    .replace(/<hr\s*\/?>/gi, '\n\n---\n\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
      const clean = inner.replace(/<\/?p[^>]*>/gi, '').trim();
      return `\n\n${clean
        .split(/<br\s*\/?>|\n/i)
        .map((line) => `> ${line.trim()}`)
        .join('\n')}\n\n`;
    })
    .replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
      const items = inner.match(/<li[^>]*>[\s\S]*?<\/li>/gi) ?? [];
      return `\n\n${items
        .map((li) => `- ${li.replace(/<\/?li[^>]*>/gi, '').trim()}`)
        .join('\n')}\n\n`;
    })
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
      const items = inner.match(/<li[^>]*>[\s\S]*?<\/li>/gi) ?? [];
      return `\n\n${items
        .map((li, i) => `${i + 1}. ${li.replace(/<\/?li[^>]*>/gi, '').trim()}`)
        .join('\n')}\n\n`;
    })
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<(s|del|strike)[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/?(p|div)[^>]*>/gi, '\n\n');

  md = md
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return md;
}

export function renderContentHtml(value: string): string {
  if (!value) return '';
  if (looksLikeHtml(value)) return sanitizeRichHtml(value);
  return markdownToHtml(value);
}

export function isPlainInlineText(value: string): boolean {
  return !looksLikeHtml(value) && !/^#{1,4}\s|^\s*[-*]\s|```/m.test(value);
}
