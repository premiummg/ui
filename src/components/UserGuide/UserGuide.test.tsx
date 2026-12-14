import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { FiClock } from 'react-icons/fi';
import { ToastProvider } from '../Toaster';
import { UiLangProvider } from '../../lib/i18n';
import { GuideIndexScreen, GuideSectionScreen } from './GuideScreens';
import { resolveGuide, type DocSection } from './types';

interface Viewer { role: string }

const timesheets: DocSection<'send' | 'review', Viewer> = {
  id: 'timesheets',
  icon: FiClock,
  topics: [{ id: 'send' }, { id: 'review', show: (v) => v.role === 'manager' }],
  text: {
    en: { title: 'Timesheets', summary: 'Your hours', intro: 'Send your hours.', topics: {
      send: { title: 'Sending your hours', blocks: [{ steps: ['Tap **Submit**.'] }, { shot: 'ts-send', alt: 'The form' }] },
      review: { title: 'Reviewing the crew', blocks: [{ p: 'Open **Review**.' }] },
    } },
    fr: { title: 'Feuilles de temps', summary: 'Vos heures', intro: 'Envoyez vos heures.', topics: {
      send: { title: 'Envoyer vos heures', blocks: [{ steps: ['Touchez **Soumettre**.'] }, { shot: 'ts-send', alt: 'Le formulaire' }] },
      review: { title: 'Réviser l’équipe', blocks: [{ p: 'Ouvrez **Réviser**.' }] },
    } },
  },
};
const admin: DocSection<'divisions', Viewer> = {
  id: 'admin', icon: FiClock, show: (v) => v.role === 'admin', topics: [{ id: 'divisions' }],
  text: {
    en: { title: 'Admin', summary: '', intro: '', topics: { divisions: { title: 'Divisions', blocks: [] } } },
    fr: { title: 'Admin', summary: '', intro: '', topics: { divisions: { title: 'Divisions', blocks: [] } } },
  },
};
const ALL = [timesheets, admin] as DocSection<string, Viewer>[];

describe('resolveGuide', () => {
  it('keeps only the sections and topics the reader may read, in their language', () => {
    const worker = resolveGuide(ALL, { role: 'worker' }, 'fr');
    expect(worker.map((s) => s.id)).toEqual(['timesheets']);
    expect(worker[0].topics.map((t) => t.text.title)).toEqual(['Envoyer vos heures']);
    expect(resolveGuide(ALL, { role: 'manager' }, 'en')[0].topics).toHaveLength(2);
  });
});

function at(path: string, lang: 'en' | 'fr' = 'en') {
  const sections = resolveGuide(ALL, { role: 'worker' }, lang);
  return render(
    <UiLangProvider lang={lang}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/docs" element={<GuideIndexScreen sections={sections} />} />
            <Route path="/docs/:sectionId" element={<SectionRoute sections={sections} />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </UiLangProvider>,
  );
}

function SectionRoute({ sections }: { sections: ReturnType<typeof resolveGuide> }) {
  const { sectionId } = useParams();
  return <GuideSectionScreen sections={sections} sectionId={sectionId} quebecFlag />;
}

describe('GuideIndexScreen', () => {
  it('shows a card per section with its count of topics', () => {
    at('/docs');
    expect(screen.getByText('Timesheets')).toBeInTheDocument();
    expect(screen.getByText('Your hours · 1 topic')).toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });
});

describe('GuideSectionScreen', () => {
  it('draws the topics with bold names, numbered steps and the shot of the reader’s language', () => {
    at('/docs/timesheets', 'fr');
    expect(screen.getByRole('heading', { name: 'Envoyer vos heures' })).toBeInTheDocument();
    expect(screen.getByText('Soumettre').tagName).toBe('STRONG');
    expect(screen.getByAltText('Le formulaire')).toHaveAttribute('src', '/guide/fr/ts-send.jpg');
  });

  it('sends a section the reader cannot read back to the guide', () => {
    at('/docs/admin');
    expect(screen.getByText('Your hours · 1 topic')).toBeInTheDocument();
  });
});
