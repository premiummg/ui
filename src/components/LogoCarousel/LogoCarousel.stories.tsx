import type { Meta, StoryObj } from '@storybook/react';
import { LogoCarousel } from './LogoCarousel';

const meta: Meta<typeof LogoCarousel> = {
  title: 'Components/LogoCarousel',
  component: LogoCarousel,
  args: {
    items: [
      { name: 'UL Solutions', href: 'https://www.ul.com' },
      { name: 'Hilti', href: 'https://www.hilti.ca' },
      { name: 'Arrow' },
      { name: 'Carboline' },
      { name: 'NUCO' },
      { name: 'Tremco' },
      { name: 'STI' },
      { name: 'COR' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'Partner logos that scroll on their own. Hover the logos (or tab to one) to hold them still; the Pause button stops the strip for good. A card without a logo shows its name; a card with `href` is a link.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof LogoCarousel>;

export const Default: Story = {};

export const ShortList: Story = {
  args: { items: [{ name: 'Hilti' }, { name: 'Tremco' }, { name: 'Carboline' }] },
};
