import type { Meta, StoryObj } from '@storybook/react';
import { TeamGrid } from './TeamGrid';

const meta: Meta<typeof TeamGrid> = {
  title: 'Components/TeamGrid',
  component: TeamGrid,
  args: {
    groups: [
      {
        title: 'Directors of Operations',
        people: [
          { name: 'Jeremiah MacLeod', role: 'Regional Director of Operations (Caulking & Fire Solutions Atlantic)' },
          { name: 'David Johnson', role: 'Director of Operations (Drywall)' },
          { name: 'Victor Wootton', role: 'Director of Operations (Fire Solutions - Ottawa)' },
        ],
      },
      {
        title: 'Finance and Strategy',
        people: [
          { name: 'Audrée McClure', role: 'Chief Financial Officer' },
          { name: 'Ron Sta Ana', role: 'Chief Strategy Officer' },
        ],
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'A team by group. Each person is a TeamMemberCard: a 4:5 portrait with the red 45-degree corner, or the brand texture and the initials until a photo exists.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof TeamGrid>;

export const Default: Story = {};
