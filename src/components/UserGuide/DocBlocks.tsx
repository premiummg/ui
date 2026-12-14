import { Fragment, useState, type ReactNode } from 'react';
import { Alert } from '../Alert';
import { useUiLang } from '../../lib/i18n';
import type { DocBlock } from './types';

// **word** is drawn bold: the name of a button or field, as it reads on the screen.
function Rich({ text }: { text: string }): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) => (i % 2 === 1
    ? <strong key={i} className="font-semibold text-gray-900 dark:text-gray-100">{part}</strong>
    : <Fragment key={i}>{part}</Fragment>));
}

interface ShotProps { src: string; alt: string; mobile?: boolean }

function Shot({ src, alt, mobile }: ShotProps) {
  const [missing, setMissing] = useState(false);
  // Shots are taken at twice the screen's pixels: drawn at half their width they show at the size of the real
  // screen, so a small crop (the language switch) is not blown up to the whole column.
  const [width, setWidth] = useState<number>();
  if (missing) return null;
  return (
    <figure className="max-w-full" style={{ width: width ? Math.min(width, mobile ? 300 : width) : undefined }}>
      {/* Opens full size in a new tab, for a screenshot too small to read on a phone. */}
      <a href={src} target="_blank" rel="noreferrer" className="block">
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={(e) => setWidth(e.currentTarget.naturalWidth / 2)}
          onError={() => setMissing(true)}
          className="w-full rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
        />
      </a>
    </figure>
  );
}

export interface DocBlocksProps {
  blocks: DocBlock[];
  // Where the screenshots are served: <imageBase>/<lang>/<shot>.jpg. Defaults to /guide.
  imageBase?: string;
  // The reader's division shows the Quebec flag: a shot marked `flag` uses its -qc version.
  quebecFlag?: boolean;
}

/** The blocks of one topic: paragraphs, numbered steps, lists, tips and screenshots. */
export function DocBlocks({ blocks, imageBase = '/guide', quebecFlag = false }: DocBlocksProps) {
  const lang = useUiLang();
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">
      {blocks.map((b, i) => {
        if ('p' in b) return <p key={i}><Rich text={b.p} /></p>;
        if ('steps' in b) {
          return (
            <ol key={i} className="space-y-2.5">
              {b.steps.map((step, n) => (
                <li key={n} className="flex gap-3">
                  {/* The same red circle and number as the marks on the screenshot. */}
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: 'var(--premium-red)' }}>
                    {n + 1}
                  </span>
                  <span><Rich text={step} /></span>
                </li>
              ))}
            </ol>
          );
        }
        if ('list' in b) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5">
              {b.list.map((item, n) => <li key={n}><Rich text={item} /></li>)}
            </ul>
          );
        }
        if ('tip' in b) return <Alert key={i} variant="info" text={<Rich text={b.tip} />} />;
        const src = `${imageBase}/${lang}/${b.shot}${b.flag && quebecFlag ? '-qc' : ''}.jpg`;
        // Keyed by its file, so a shot that failed to load in one language is tried again in the other.
        return <Shot key={`${i}-${src}`} src={src} alt={b.alt} mobile={b.mobile} />;
      })}
    </div>
  );
}
