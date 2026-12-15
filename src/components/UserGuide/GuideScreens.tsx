import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiLink } from 'react-icons/fi';
import { Card } from '../Card';
import { FilterLabel } from '../FilterLabel';
import { IconButton } from '../IconButton';
import { NavTile } from '../NavTile';
import { PageHeader } from '../PageHeader';
import { SearchInput } from '../SearchInput';
import { useToast } from '../Toaster';
import { useGoBack, useLeaveTo } from '../../hooks/useGoBack';
import { copyToClipboard } from '../../lib/clipboard';
import { isPlainLeftClick } from '../../lib/linkClick';
import { useUiText } from '../../lib/i18n';
import { DocBlocks } from './DocBlocks';
import type { VisibleSection } from './types';
import { matchesSearch } from '../../lib/searchText';

const TEXT = {
  en: {
    dashboard: 'Dashboard',
    help: 'Help',
    eyebrow: 'User guide',
    title: 'How to use the app',
    intro: 'Each section explains one part of the app: what it is for and how to use it, step by step. You only see the parts your role uses.',
    searchLabel: 'Search',
    searchPlaceholder: 'Find a topic…',
    noResults: (q: string) => `No topic matches "${q}".`,
    inThisSection: 'In this section',
    topicCount: (n: number) => `${n} ${n === 1 ? 'topic' : 'topics'}`,
    copyLink: 'Copy the link to this topic',
    linkCopied: 'Link copied. Send it to whoever needs this topic.',
  },
  fr: {
    dashboard: 'Tableau de bord',
    help: 'Aide',
    eyebrow: 'Guide d’utilisation',
    title: 'Comment utiliser l’application',
    intro: 'Chaque section explique une partie de l’application : à quoi elle sert et comment l’utiliser, étape par étape. Vous ne voyez que les parties que votre rôle utilise.',
    searchLabel: 'Recherche',
    searchPlaceholder: 'Trouver un sujet…',
    noResults: (q: string) => `Aucun sujet ne correspond à « ${q} ».`,
    inThisSection: 'Dans cette section',
    topicCount: (n: number) => `${n} ${n === 1 ? 'sujet' : 'sujets'}`,
    copyLink: 'Copier le lien de ce sujet',
    linkCopied: 'Lien copié. Envoyez-le à la personne qui a besoin de ce sujet.',
  },
};

export interface GuideIndexScreenProps {
  // The sections this reader may read, from resolveGuide.
  sections: VisibleSection[];
  // Where the guide lives. Defaults to /docs.
  basePath?: string;
  // Where its back link goes when there is no page to go back to, and what it says. Default: / and "Dashboard".
  backTo?: string;
  backLabel?: string;
  // The heading and the line under it, when the app names itself ("How to use the intranet").
  title?: string;
  intro?: string;
}

/** The user guide's first page: one card per section the person may read, and a search over every topic's title. */
export function GuideIndexScreen({ sections, basePath = '/docs', backTo = '/', backLabel, title, intro }: GuideIndexScreenProps) {
  const t = useUiText(TEXT);
  const navigate = useNavigate();
  const goBack = useGoBack(backTo);
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const matches = q
    ? sections.flatMap((s) => s.topics
      .filter((topic) => matchesSearch(q, topic.text.title, s.title))
      .map((topic) => ({ section: s, topic })))
    : [];

  return (
    <>
      <PageHeader backLabel={backLabel ?? t.dashboard} onBack={goBack}>
        <p className="pmg-eyebrow text-white/70 mb-1.5">{t.eyebrow}</p>
        <h1 className="font-heading font-black text-xl sm:text-2xl text-white leading-none">{title ?? t.title}</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/85">{intro ?? t.intro}</p>
      </PageHeader>
      <div className="pmg-stripe h-0.75 mb-5" />

      <div className="mb-5 w-full sm:w-80">
        <FilterLabel text={t.searchLabel} />
        <SearchInput value={query} onChange={setQuery} placeholder={t.searchPlaceholder} className="w-full" debounceMs={0} />
      </div>

      {q ? (
        matches.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500">{t.noResults(query.trim())}</p>
        ) : (
          <Card padding={false}>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {matches.map(({ section, topic }) => {
                const href = `${basePath}/${section.id}#${topic.id}`;
                return (
                  <li key={`${section.id}-${topic.id}`}>
                    <a
                      href={href}
                      onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); navigate(href); }}
                      className="block px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                    >
                      <span className="block text-xs text-gray-400">{section.title}</span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">{topic.text.title}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </Card>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sections.map((s) => (
            <NavTile
              key={s.id}
              icon={s.icon}
              label={s.title}
              description={`${s.summary} · ${t.topicCount(s.topics.length)}`}
              href={`${basePath}/${s.id}`}
              onClick={() => navigate(`${basePath}/${s.id}`)}
            />
          ))}
        </div>
      )}
    </>
  );
}

export interface GuideSectionScreenProps {
  sections: VisibleSection[];
  // The section in the route (/docs/:sectionId).
  sectionId: string | undefined;
  basePath?: string;
  // The back link's text. Defaults to "Help".
  backLabel?: string;
  imageBase?: string;
  quebecFlag?: boolean;
}

/**
 * One section of the user guide: its topics in order, each with a link of its own (/docs/timesheets#review) that a
 * manager can send to whoever needs that one topic. A section this reader cannot read, or that does not exist, leads
 * back to the guide's first page.
 */
export function GuideSectionScreen({ sections, sectionId, basePath = '/docs', backLabel, imageBase, quebecFlag }: GuideSectionScreenProps) {
  const t = useUiText(TEXT);
  const navigate = useNavigate();
  // Back steps onto the guide's first page when that is where the reader came from, instead of pushing a second copy
  // of it: a pushed copy sent the guide's own back arrow to this section again, forever.
  const leaveTo = useLeaveTo();
  const { hash } = useLocation();
  const { toast } = useToast();
  const current = sections.find((s) => s.id === sectionId);
  const unknown = sections.length > 0 && !current;

  // A link to a topic lands on it once the page is drawn.
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' });
  }, [hash, sectionId, current]);

  useEffect(() => {
    if (unknown) navigate(basePath, { replace: true });
  }, [unknown, navigate, basePath]);

  if (!current) return null;

  const copyLink = async (topicId: string) => {
    await copyToClipboard(`${window.location.origin}${basePath}/${current.id}#${topicId}`);
    toast(t.linkCopied, 'success');
  };

  const Icon = current.icon;
  return (
    <>
      <PageHeader backLabel={backLabel ?? t.help} onBack={() => leaveTo(basePath)}>
        <p className="pmg-eyebrow text-white/70 mb-1.5">{t.eyebrow}</p>
        <h1 className="flex items-center gap-2.5 font-heading font-black text-xl sm:text-2xl text-white leading-none">
          <Icon className="shrink-0" /> {current.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-white/85">{current.intro}</p>
      </PageHeader>
      <div className="pmg-stripe h-0.75 mb-5" />

      {/* One column on a phone that never grows past the screen: a wide screenshot shrinks to it instead. */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t.inThisSection} className="lg:sticky lg:top-24 lg:self-start">
          <Card padding={false} className="p-4">
            <p className="pmg-eyebrow mb-2 text-gray-500">{t.inThisSection}</p>
            <ul className="space-y-1 text-sm">
              {current.topics.map((topic) => (
                <li key={topic.id}>
                  {/* Jumping to a topic replaces the hash rather than adding a history entry, so the back arrow and the
                      browser's back button leave the section in one step. */}
                  <a
                    href={`#${topic.id}`}
                    onClick={(e) => {
                      if (!isPlainLeftClick(e)) return;
                      e.preventDefault();
                      document.getElementById(topic.id)?.scrollIntoView({ block: 'start' });
                      navigate(`#${topic.id}`, { replace: true });
                    }}
                    className="block rounded-md px-2 py-1.5 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
                    {topic.text.title}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </nav>

        <div className="space-y-5">
          {current.topics.map((topic) => (
            <Card key={topic.id} id={topic.id} className="scroll-mt-24">
              <div className="mb-4 flex items-start justify-between gap-3">
                <h2 className="font-heading text-lg font-extrabold text-gray-900 dark:text-gray-100">{topic.text.title}</h2>
                <IconButton aria-label={t.copyLink} title={t.copyLink} size="sm" onClick={() => void copyLink(topic.id)}>
                  <FiLink />
                </IconButton>
              </div>
              <DocBlocks blocks={topic.text.blocks} imageBase={imageBase} quebecFlag={quebecFlag} />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
