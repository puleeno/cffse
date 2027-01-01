import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minus,
  Quote,
  RemoveFormatting,
  Strikethrough,
  X,
} from 'lucide-react';
import {
  htmlToMarkdown,
  markdownToHtml,
  renderContentHtml,
  sanitizeRichHtml,
} from '../utils/richText';

export type RichEditorMode = 'visual' | 'markdown' | 'html';

interface RichEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  label?: string;
  placeholder?: string;
  compact?: boolean;
  defaultMode?: RichEditorMode;
}

export function RichEditor({
  value,
  onChange,
  label,
  placeholder = 'Write content…',
  compact = false,
  defaultMode = 'visual',
}: RichEditorProps) {
  const [mode, setMode] = useState<RichEditorMode>(defaultMode);
  const [expanded, setExpanded] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');

  const [mdDraft, setMdDraft] = useState(() => htmlToMarkdown(renderContentHtml(value)));
  const [htmlDraft, setHtmlDraft] = useState(() => renderContentHtml(value));

  const visualRef = useRef<HTMLDivElement | null>(null);
  const sourceRef = useRef<HTMLTextAreaElement | null>(null);
  const lastEmittedRef = useRef<string>(value);
  const savedRangeRef = useRef<Range | null>(null);

  // Sync incoming external changes (e.g., Undo/Redo or selecting another block)
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    const html = renderContentHtml(value);
    setHtmlDraft(html);
    setMdDraft(htmlToMarkdown(html));
    if (visualRef.current && mode === 'visual') {
      visualRef.current.innerHTML = html;
    }
  }, [value, mode]);

  // Keep visual DOM synced when switching into visual mode or expanding
  useEffect(() => {
    if (mode === 'visual' && visualRef.current) {
      const targetHtml = renderContentHtml(value);
      if (visualRef.current.innerHTML !== targetHtml) {
        visualRef.current.innerHTML = targetHtml;
      }
    }
  }, [mode, expanded, value]);

  const emit = (next: string) => {
    lastEmittedRef.current = next;
    onChange(next);
  };

  const handleSwitchMode = (nextMode: RichEditorMode) => {
    if (nextMode === mode) return;
    const currentHtml =
      mode === 'visual'
        ? sanitizeRichHtml(visualRef.current?.innerHTML ?? htmlDraft)
        : mode === 'markdown'
          ? markdownToHtml(mdDraft)
          : sanitizeRichHtml(htmlDraft);

    setHtmlDraft(currentHtml);
    setMdDraft(htmlToMarkdown(currentHtml));
    emit(nextMode === 'markdown' ? htmlToMarkdown(currentHtml) : currentHtml);
    setMode(nextMode);
    setLinkOpen(false);
  };

  const handleVisualInput = () => {
    const raw = visualRef.current?.innerHTML ?? '';
    const clean = sanitizeRichHtml(raw);
    setHtmlDraft(clean);
    emit(clean);
  };

  const handleMarkdownChange = (nextMd: string) => {
    setMdDraft(nextMd);
    const html = markdownToHtml(nextMd);
    setHtmlDraft(html);
    emit(nextMd);
  };

  const handleHtmlChange = (nextHtml: string) => {
    setHtmlDraft(nextHtml);
    emit(sanitizeRichHtml(nextHtml));
  };

  const execVisual = (command: string, arg?: string) => {
    visualRef.current?.focus();
    document.execCommand(command, false, arg);
    handleVisualInput();
  };

  const wrapSourceSelection = (before: string, after = '', fallback = 'text') => {
    const el = sourceRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const current = el.value;
    const selected = current.slice(start, end) || fallback;
    const next = current.slice(0, start) + before + selected + after + current.slice(end);
    if (mode === 'markdown') {
      handleMarkdownChange(next);
    } else {
      handleHtmlChange(next);
    }
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleToolbarAction = (action: string) => {
    if (mode === 'visual') {
      switch (action) {
        case 'bold':
          execVisual('bold');
          break;
        case 'italic':
          execVisual('italic');
          break;
        case 'strike':
          execVisual('strikeThrough');
          break;
        case 'h2':
          execVisual('formatBlock', '<h2>');
          break;
        case 'h3':
          execVisual('formatBlock', '<h3>');
          break;
        case 'ul':
          execVisual('insertUnorderedList');
          break;
        case 'ol':
          execVisual('insertOrderedList');
          break;
        case 'quote':
          execVisual('formatBlock', '<blockquote>');
          break;
        case 'code': {
          const sel = window.getSelection();
          const txt = sel?.toString() || 'code';
          execVisual('insertHTML', `<code>${txt.replace(/</g, '&lt;')}</code>`);
          break;
        }
        case 'hr':
          execVisual('insertHorizontalRule');
          break;
        case 'clear':
          execVisual('removeFormat');
          break;
        case 'link': {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            savedRangeRef.current = sel.getRangeAt(0).cloneRange();
            setLinkText(sel.toString());
          }
          setLinkOpen((prev) => !prev);
          break;
        }
      }
      return;
    }

    if (mode === 'markdown') {
      switch (action) {
        case 'bold':
          wrapSourceSelection('**', '**', 'bold text');
          break;
        case 'italic':
          wrapSourceSelection('*', '*', 'italic text');
          break;
        case 'strike':
          wrapSourceSelection('~~', '~~', 'strikethrough');
          break;
        case 'h2':
          wrapSourceSelection('\n## ', '\n', 'Heading');
          break;
        case 'h3':
          wrapSourceSelection('\n### ', '\n', 'Subheading');
          break;
        case 'ul':
          wrapSourceSelection('\n- ', '', 'List item');
          break;
        case 'ol':
          wrapSourceSelection('\n1. ', '', 'List item');
          break;
        case 'quote':
          wrapSourceSelection('\n> ', '', 'Quote text');
          break;
        case 'code':
          wrapSourceSelection('`', '`', 'code');
          break;
        case 'hr':
          wrapSourceSelection('\n---\n', '', '');
          break;
        case 'link':
          setLinkOpen((prev) => !prev);
          break;
      }
      return;
    }

    // HTML mode
    switch (action) {
      case 'bold':
        wrapSourceSelection('<strong>', '</strong>', 'bold');
        break;
      case 'italic':
        wrapSourceSelection('<em>', '</em>', 'italic');
        break;
      case 'strike':
        wrapSourceSelection('<s>', '</s>', 'text');
        break;
      case 'h2':
        wrapSourceSelection('<h2>', '</h2>', 'Heading');
        break;
      case 'h3':
        wrapSourceSelection('<h3>', '</h3>', 'Subheading');
        break;
      case 'ul':
        wrapSourceSelection('<ul>\n  <li>', '</li>\n</ul>', 'Item');
        break;
      case 'ol':
        wrapSourceSelection('<ol>\n  <li>', '</li>\n</ol>', 'Item');
        break;
      case 'quote':
        wrapSourceSelection('<blockquote>', '</blockquote>', 'Quote');
        break;
      case 'code':
        wrapSourceSelection('<code>', '</code>', 'code');
        break;
      case 'hr':
        wrapSourceSelection('\n<hr />\n', '', '');
        break;
      case 'link':
        setLinkOpen((prev) => !prev);
        break;
    }
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const url = linkUrl.trim();
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/') && !url.startsWith('#') && !url.startsWith('mailto:'))) {
      return;
    }
    const labelText = linkText.trim() || url;
    if (mode === 'visual') {
      visualRef.current?.focus();
      if (savedRangeRef.current) {
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(savedRangeRef.current);
      }
      const safeHref = url.replace(/"/g, '&quot;');
      const safeLabel = labelText.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      execVisual('insertHTML', `<a href="${safeHref}" rel="noopener noreferrer">${safeLabel}</a>`);
    } else if (mode === 'markdown') {
      wrapSourceSelection(`[${labelText}](`, ')', url);
    } else {
      wrapSourceSelection(`<a href="${url}">`, '</a>', labelText);
    }
    setLinkOpen(false);
    setLinkText('');
    setLinkUrl('https://');
  };

  const toolbarItems = compact
    ? [
        { id: 'bold', icon: Bold, title: 'Bold' },
        { id: 'italic', icon: Italic, title: 'Italic' },
        { id: 'code', icon: Code, title: 'Code' },
        { id: 'link', icon: Link2, title: 'Insert link' },
        { id: 'ul', icon: List, title: 'Bullet list' },
      ]
    : [
        { id: 'bold', icon: Bold, title: 'Bold' },
        { id: 'italic', icon: Italic, title: 'Italic' },
        { id: 'strike', icon: Strikethrough, title: 'Strikethrough' },
        { id: 'h2', icon: Heading2, title: 'Heading 2' },
        { id: 'h3', icon: Heading3, title: 'Heading 3' },
        { id: 'ul', icon: List, title: 'Bullet list' },
        { id: 'ol', icon: ListOrdered, title: 'Numbered list' },
        { id: 'quote', icon: Quote, title: 'Blockquote' },
        { id: 'code', icon: Code, title: 'Inline code' },
        { id: 'link', icon: Link2, title: 'Insert link' },
        { id: 'hr', icon: Minus, title: 'Divider' },
        { id: 'clear', icon: RemoveFormatting, title: 'Clear formatting' },
      ];

  const renderSurface = (isModal: boolean) => (
    <div
      className={`border border-zinc-200 rounded-md bg-white overflow-hidden focus-within:border-orange-600 focus-within:ring-2 focus-within:ring-orange-600/15 transition-colors flex flex-col ${
        isModal ? 'flex-1 min-h-[380px]' : ''
      }`}
    >
      {/* Mode + expand bar */}
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-zinc-50 border-b border-zinc-200">
        <div className="flex items-center gap-0.5 bg-zinc-200/70 p-0.5 rounded">
          {(
            [
              { id: 'visual', label: 'Visual' },
              { id: 'markdown', label: 'MD' },
              { id: 'html', label: 'HTML' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSwitchMode(item.id)}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                mode === item.id
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {!isModal && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            title="Expand editor"
            aria-label="Expand editor"
            className="p-1 text-zinc-400 hover:text-zinc-800 rounded transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Formatting toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1 border-b border-zinc-100 bg-white">
        {toolbarItems.map(({ id, icon: Icon, title }) => (
          <button
            key={id}
            type="button"
            title={title}
            aria-label={title}
            onMouseDown={(e) => {
              e.preventDefault();
              handleToolbarAction(id);
            }}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded transition-colors"
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Inline link creator */}
      {linkOpen && (
        <form
          onSubmit={handleInsertLink}
          className="flex flex-wrap items-center gap-1.5 px-2 py-2 bg-zinc-50 border-b border-zinc-200"
        >
          <input
            type="text"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="Label"
            className="flex-1 min-w-[90px] px-2 py-1 text-xs bg-white border border-zinc-200 rounded focus:outline-none focus:border-orange-600"
          />
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https:// or /path"
            required
            className="flex-1 min-w-[120px] px-2 py-1 text-xs font-mono bg-white border border-zinc-200 rounded focus:outline-none focus:border-orange-600"
          />
          <button
            type="submit"
            className="px-2.5 py-1 text-xs font-medium bg-orange-700 text-white rounded hover:bg-orange-800"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="p-1 text-zinc-400 hover:text-zinc-700"
            aria-label="Cancel link"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* Editable surface */}
      {mode === 'visual' ? (
        <div
          ref={visualRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleVisualInput}
          data-placeholder={placeholder}
          className={`rich-editor-surface px-3 py-2.5 text-sm text-zinc-900 overflow-y-auto focus:outline-none ${
            isModal ? 'flex-1 min-h-[320px]' : compact ? 'min-h-[76px] max-h-[160px]' : 'min-h-[128px] max-h-[260px]'
          }`}
        />
      ) : (
        <textarea
          ref={sourceRef}
          value={mode === 'markdown' ? mdDraft : htmlDraft}
          onChange={(e) =>
            mode === 'markdown'
              ? handleMarkdownChange(e.target.value)
              : handleHtmlChange(e.target.value)
          }
          spellCheck={false}
          placeholder={
            mode === 'markdown'
              ? 'Write Markdown (## Heading, **bold**, - list, [link](url))…'
              : '<p>Write semantic HTML…</p>'
          }
          className={`w-full px-3 py-2.5 font-mono text-xs leading-relaxed text-zinc-900 bg-white resize-y focus:outline-none ${
            isModal ? 'flex-1 min-h-[320px]' : compact ? 'min-h-[76px]' : 'min-h-[140px]'
          }`}
        />
      )}
    </div>
  );

  return (
    <div>
      {label && <label className="block text-xs font-medium text-zinc-600 mb-1.5">{label}</label>}
      {renderSurface(false)}

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
          <div className="bg-white border border-zinc-200 rounded-lg shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 bg-zinc-50">
              <span className="text-sm font-semibold text-zinc-900">
                {label || 'Content editor'}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-zinc-900 text-white rounded hover:bg-zinc-800"
              >
                <X className="w-3.5 h-3.5" /> Done
              </button>
            </div>
            <div className="p-4 flex-1 flex flex-col min-h-0 overflow-hidden">
              {renderSurface(true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
