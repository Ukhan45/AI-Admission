// components/MarkdownMessage.tsx
// Renders an AI chat reply as formatted text: **bold**, lists, headings, tables,
// links and <br> line breaks (including inside table cells).
// No dependencies, and it never uses dangerouslySetInnerHTML, so a reply can
// not inject HTML into the page.
'use client';

import React, { useMemo } from 'react';

const BR = '\u0001'; // marks a <br> inside a table cell

// ── 1. Normalise what the model sent ─────────────────────────────────────────
function normalize(src: string): string {
  const out: string[] = [];
  for (const line of src.replace(/\r\n/g, '\n').split('\n')) {
    if (line.trim().startsWith('|')) {
      out.push(line.replace(/<br\s*\/?>/gi, BR)); // keep table rows on one line
    } else {
      out.push(...line.replace(/<br\s*\/?>/gi, '\n').split('\n'));
    }
  }
  // Remove any other HTML tags (shown as text otherwise)
  return out.join('\n').replace(/<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/gi, '');
}

// ── 2. Inline formatting ─────────────────────────────────────────────────────
const INLINE =
  /\*\*([^*]+?)\*\*|__([^_]+?)__|`([^`]+?)`|\[([^\]]+?)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>)\]]+)|\*([^*\s][^*]*?[^*\s]|[^*\s])\*|\u0001/g;

function inline(text: string, key: string, depth = 0): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pushText = (s: string) => {
    const clean = s.replace(/\*\*/g, ''); // a stray ** is never meant to be shown
    if (!clean) return;
    clean.split('\n').forEach((part, idx) => {
      if (idx > 0) nodes.push(<br key={`${key}-nl-${nodes.length}`} />);
      if (part) nodes.push(part);
    });
  };

  const re = new RegExp(INLINE.source, 'g');
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) pushText(text.slice(last, m.index));
    const k = `${key}-${i++}`;

    if (m[0] === BR) {
      nodes.push(<br key={k} />);
    } else if (m[1] !== undefined || m[2] !== undefined) {
      const inner = (m[1] ?? m[2]) as string;
      nodes.push(<strong key={k}>{depth < 2 ? inline(inner, k, depth + 1) : inner}</strong>);
    } else if (m[3] !== undefined) {
      nodes.push(
        <code key={k} className="rounded bg-[#0A1424] border border-[#1D3350] text-[#7FE9CF] px-1 py-0.5 text-[0.85em]">{m[3]}</code>
      );
    } else if (m[4] !== undefined) {
      nodes.push(
        <a key={k} href={m[5]} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00D6A0] underline">
          {m[4]}
        </a>
      );
    } else if (m[6] !== undefined) {
      const trailing = (m[6].match(/[.,;:!?]+$/) ?? [''])[0];
      const url = trailing ? m[6].slice(0, -trailing.length) : m[6];
      nodes.push(
        <a key={k} href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00D6A0] underline break-all">
          {url}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else if (m[7] !== undefined) {
      nodes.push(<em key={k}>{m[7]}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) pushText(text.slice(last));
  return nodes;
}

// ── 3. Block structure ───────────────────────────────────────────────────────
type Align = 'left' | 'center' | 'right';
type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; level: number; text: string }
  | { type: 'list'; ordered: boolean; items: { text: string; level: number }[] }
  | { type: 'table'; header: string[]; rows: string[][]; align: Align[] }
  | { type: 'code'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'hr' };

const isSeparator = (l: string) =>
  l.includes('-') && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);

const splitRow = (l: string) => {
  let s = l.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
};

const LIST_RE = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*)$/;
const HR_RE = /^\s*([-*_])(\s*\1){2,}\s*$/;

function startsBlock(lines: string[], i: number): boolean {
  const l = lines[i];
  return (
    /^\s*```/.test(l) ||
    HEADING_RE.test(l) ||
    HR_RE.test(l) ||
    LIST_RE.test(l) ||
    /^\s*>/.test(l) ||
    (l.trim().startsWith('|') && i + 1 < lines.length && isSeparator(lines[i + 1]))
  );
}

export function parseMarkdown(src: string): Block[] {
  const lines = normalize(src).split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // fenced code
    if (/^\s*```/.test(line)) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      i++; // closing fence
      blocks.push({ type: 'code', text: code.join('\n') });
      continue;
    }

    // table
    if (line.trim().startsWith('|') && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const header = splitRow(line);
      const align = splitRow(lines[i + 1]).map<Align>((c) =>
        c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left'
      );
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(splitRow(lines[i++]));
      blocks.push({ type: 'table', header, rows, align });
      continue;
    }

    // heading
    const h = line.match(HEADING_RE);
    if (h) { blocks.push({ type: 'h', level: h[1].length, text: h[2] }); i++; continue; }

    // rule
    if (HR_RE.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }

    // quote
    if (/^\s*>/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push({ type: 'quote', text: q.join('\n') });
      continue;
    }

    // list
    const li = line.match(LIST_RE);
    if (li) {
      const ordered = /\d/.test(li[2]);
      const items: { text: string; level: number }[] = [];
      while (i < lines.length) {
        const m = lines[i].match(LIST_RE);
        if (!m) break;
        if (/\d/.test(m[2]) !== ordered) break; // a different kind of list starts a new list
        const indent = m[1].replace(/\t/g, '    ').length;
        items.push({ text: m[3], level: Math.min(2, Math.floor(indent / 2)) });
        i++;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // paragraph
    const para: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines, i)) para.push(lines[i++]);
    blocks.push({ type: 'p', text: para.join('\n') });
  }
  return blocks;
}

// ── 4. Component ─────────────────────────────────────────────────────────────
export default function MarkdownMessage({ content }: { content: string }) {
  const blocks = useMemo(() => parseMarkdown(content ?? ''), [content]);

  return (
    <div className="space-y-2 break-words [&_*]:max-w-full">
      {blocks.map((b, bi) => {
        const k = `b${bi}`;
        switch (b.type) {
          case 'p':
            return <p key={k}>{inline(b.text, k)}</p>;

          case 'h':
            return (
              <p key={k} className={`font-bold text-[#F4F8FC] ${b.level <= 2 ? 'text-base' : 'text-sm'} pt-1`}>
                {inline(b.text, k)}
              </p>
            );

          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag key={k} className={`${b.ordered ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}>
                {b.items.map((it, ii) => (
                  <li key={`${k}-${ii}`} style={it.level ? { marginLeft: it.level * 14 } : undefined}>
                    {inline(it.text, `${k}-${ii}`)}
                  </li>
                ))}
              </Tag>
            );
          }

          case 'table':
            return (
              <div key={k} className="-mx-1 overflow-x-auto">
                <table className="w-full min-w-[26rem] border-collapse text-xs">
                  <thead>
                    <tr>
                      {b.header.map((c, ci) => (
                        <th
                          key={`${k}-h${ci}`}
                          style={{ textAlign: b.align[ci] ?? 'left' }}
                          className="border border-[#1D3350] bg-[#12233A] px-2 py-1.5 align-top font-bold text-[#F4F8FC]"
                        >
                          {inline(c, `${k}-h${ci}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, ri) => (
                      <tr key={`${k}-r${ri}`}>
                        {b.header.map((_, ci) => (
                          <td
                            key={`${k}-r${ri}c${ci}`}
                            style={{ textAlign: b.align[ci] ?? 'left' }}
                            className="min-w-[6rem] border border-[#1D3350] px-2 py-1.5 align-top"
                          >
                            {inline(row[ci] ?? '', `${k}-r${ri}c${ci}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'code':
            return (
              <pre key={k} className="overflow-x-auto rounded-lg bg-[#0A1424] border border-[#1D3350] text-[#F4F8FC] p-3 text-xs">
                <code>{b.text}</code>
              </pre>
            );

          case 'quote':
            return (
              <blockquote key={k} className="border-l-4 border-[#1F7F68] pl-3 text-[#A9B8CC]">
                {inline(b.text, k)}
              </blockquote>
            );

          case 'hr':
            return <hr key={k} className="border-[#1D3350]" />;
        }
      })}
    </div>
  );
}
