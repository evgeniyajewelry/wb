import React, { useEffect, useState } from 'react';
import { getMedia } from '../data/cms';

function CmsAttachment({ id, label }: { id: string; label: string }) {
  const [media, setMedia] = useState<{ url: string; type: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    void getMedia(id).then(async item => {
      if (!item) throw new Error('Material unavailable');
      const blob = await (await fetch(item.data)).blob();
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setMedia({ url: objectUrl, type: item.type });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);
  if (failed) return <span>Матеріал недоступний</span>;
  if (!media) return <span>Завантаження матеріалу…</span>;
  if (media.type.startsWith('image/')) return <img src={media.url} alt={label} className="max-w-full rounded-xl" />;
  if (media.type.startsWith('audio/')) return <audio controls src={media.url} aria-label={label} className="w-full" />;
  return <a href={media.url} target="_blank" rel="noreferrer" className="text-sage underline">{label}</a>;
}

interface ChapterContentProps {
  paragraphs: string[];
  isFirstPage?: boolean;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(<u>[\s\S]*?<\/u>|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('<u>') && token.endsWith('</u>')) {
      const inner = token.slice(3, -4);
      tokens.push(
        <span
          key={keyIdx++}
          className="font-semibold text-ink underline decoration-sage/45 decoration-1 underline-offset-4"
        >
          {renderInlineFormatting(inner)}
        </span>
      );
    } else if (token.startsWith('***') && token.endsWith('***')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold italic text-ink">
          {token.slice(3, -3)}
        </strong>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={keyIdx++} className="italic text-ink/90">
          {token.slice(1, -1)}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function stripMarkers(text: string): string {
  return text
    .replace(/<\/?u>/g, '')
    .replace(/\*\*\*/g, '')
    .replace(/\*\*/g, '')
    .replace(/^\*|\*$/g, '')
    .trim();
}

function isSectionHeading(block: string): boolean {
  if (block.includes('\n')) return false;
  const clean = stripMarkers(block);
  if (clean.length > 110) return false;
  return (
    /^(Вправа|Крок\s+\d+|ЧАСТИНА\s+\d+|ВЕЧІРНЯ ПРАКТИКА|РАНКОВА ПРАКТИКА|ПРАКТИКА ІНТЕРПРЕТАЦІЇ|Підготовка|Якір сну|Ключ|Мета|Тривалість|Час|Темп|Фінальна сторінка)/i.test(
      clean
    ) ||
    (/^(\*\*|<u>)/.test(block.trim()) && /(\*\*|<\/u>)$/.test(block.trim()) && clean.length < 95)
  );
}

export function ChapterContent({ paragraphs, isFirstPage = false }: ChapterContentProps) {
  return (
    <div className="space-y-5 text-[16px] leading-[1.78] text-ink max-w-[68ch]">
      {paragraphs.map((rawBlock, index) => {
        const block = rawBlock.trim();
        const attachment = block.match(/^!?\[([^\]]*)\]\(cms-media:([A-Za-z0-9_-]+)\)$/);
        if (attachment) return <CmsAttachment key={index} id={attachment[2]} label={attachment[1]} />;
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);

        // Multi-line bullet list where every line begins with "- "
        if (lines.length > 0 && lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={index} className="space-y-2.5 pl-5 list-disc marker:text-sage">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx} className="pl-1">
                  {renderInlineFormatting(line.slice(2))}
                </li>
              ))}
            </ul>
          );
        }

        // Ordered list block (1. ... 2. ...)
        if (lines.length > 1 && lines.every((l) => /^\d+\.\s+/.test(l))) {
          return (
            <ol key={index} className="space-y-2.5 pl-5 list-decimal marker:text-sage marker:font-mono marker:text-sm">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx} className="pl-1">
                  {renderInlineFormatting(line.replace(/^\d+\.\s+/, ''))}
                </li>
              ))}
            </ol>
          );
        }

        // Single-line section/step heading
        if (isSectionHeading(block)) {
          const cleanHeading = stripMarkers(block);
          const isMajor = /^(Вправа|ЧАСТИНА|ВЕЧІРНЯ ПРАКТИКА|РАНКОВА ПРАКТИКА|ПРАКТИКА ІНТЕРПРЕТАЦІЇ)/i.test(
            cleanHeading
          );

          if (isMajor) {
            return (
              <h2
                key={index}
                className="font-serif text-2xl sm:text-[26px] font-semibold text-ink pt-3 border-t border-line first:border-t-0 first:pt-0"
              >
                {cleanHeading}
              </h2>
            );
          }

          return (
            <h3 key={index} className="font-sans text-[17px] font-semibold text-sage-ink pt-2">
              {cleanHeading}
            </h3>
          );
        }

        // Mixed block with heading line + sub-lines or bullet list inside
        if (lines.length > 1) {
          const hasBullets = lines.some((l) => l.startsWith('- '));
          if (hasBullets) {
            return (
              <div key={index} className="space-y-2">
                {lines.map((line, lineIdx) =>
                  line.startsWith('- ') ? (
                    <div key={lineIdx} className="flex items-start gap-2.5 pl-2">
                      <span className="mt-[0.62em] h-1.5 w-1.5 rounded-full bg-sage shrink-0" aria-hidden="true" />
                      <span>{renderInlineFormatting(line.slice(2))}</span>
                    </div>
                  ) : (
                    <p key={lineIdx} className="font-medium text-ink">
                      {renderInlineFormatting(line)}
                    </p>
                  )
                )}
              </div>
            );
          }

          return (
            <p key={index} className="space-y-1">
              {lines.map((line, lineIdx) => (
                <React.Fragment key={lineIdx}>
                  {renderInlineFormatting(line)}
                  {lineIdx < lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </p>
          );
        }

        // Quoted affirmation / prompt sentence
        const isAffirmationLine =
          /^([«"]|➡️|⭐)/.test(block) && block.length < 180;
        if (isAffirmationLine) {
          return (
            <p
              key={index}
              className="font-serif text-[21px] leading-[1.55] italic text-sage-ink py-3 border-y border-line/80"
            >
              {renderInlineFormatting(block)}
            </p>
          );
        }

        // Standard paragraph (with editorial drop cap on the opening prose paragraph of page 1)
        const applyDropCap =
          isFirstPage &&
          index === 0 &&
          block.length > 120 &&
          /^[\p{L}]/u.test(block) &&
          !/^Notes:/i.test(block);

        return (
          <p
            key={index}
            className={
              applyDropCap
                ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.85] first-letter:text-sage'
                : undefined
            }
          >
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
}
