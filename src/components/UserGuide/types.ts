import type { IconType } from 'react-icons';

// The user guide every app keeps at /docs: sections of topics, each topic a list of blocks, written in English and
// French. Each app writes its own sections and decides who reads which (its viewer: role, features); the pages that
// show them are the same everywhere.

// One piece of a topic. Text may mark a word **bold**, for the name of a button or a field as the screen shows it.
export type DocBlock =
  | { p: string }
  // Numbered steps; the numbers match the numbered circles on the screenshot that follows them.
  | { steps: string[] }
  | { list: string[] }
  | { tip: string }
  // A screenshot of <imageBase>/<lang>/<shot>.jpg. `mobile` draws it narrow. `flag`: the shot shows the French flag,
  // which is the Acadian one or the Quebec one by the reader's division; the Quebec version is <shot>-qc.jpg.
  | { shot: string; alt: string; mobile?: boolean; flag?: boolean };

export interface DocTopicText {
  title: string;
  blocks: DocBlock[];
}

export interface DocSectionText<TopicId extends string> {
  title: string;
  // One line on the section's card on the guide's first page.
  summary: string;
  // What the section is for, at the top of its page.
  intro: string;
  topics: Record<TopicId, DocTopicText>;
}

// `Viewer` is whatever the app knows about the reader to decide what they may read.
export interface DocSection<TopicId extends string = string, Viewer = unknown> {
  id: string;
  icon: IconType;
  show?: (v: Viewer) => boolean;
  topics: { id: TopicId; show?: (v: Viewer) => boolean }[];
  text: { en: DocSectionText<TopicId>; fr: DocSectionText<TopicId> };
}

export interface VisibleTopic { id: string; text: DocTopicText }

export interface VisibleSection {
  id: string;
  icon: IconType;
  title: string;
  summary: string;
  intro: string;
  topics: VisibleTopic[];
}

/** The sections and topics this reader may read, in their language. A section left with no topic is dropped. */
export function resolveGuide<Viewer>(
  sections: DocSection<string, Viewer>[],
  viewer: Viewer,
  lang: 'en' | 'fr',
): VisibleSection[] {
  return sections
    .filter((s) => !s.show || s.show(viewer))
    .map((s) => {
      const text = s.text[lang];
      const topics = s.topics
        .filter((t) => !t.show || t.show(viewer))
        .map((t) => ({ id: t.id, text: text.topics[t.id] }));
      return { id: s.id, icon: s.icon, title: text.title, summary: text.summary, intro: text.intro, topics };
    })
    .filter((s) => s.topics.length > 0);
}
