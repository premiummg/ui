import type { Meta, StoryObj } from '@storybook/react';
import { QuoteCarousel } from './QuoteCarousel';

const meta: Meta<typeof QuoteCarousel> = {
  title: 'Components/QuoteCarousel',
  component: QuoteCarousel,
  args: {
    items: [
      { quote: 'Called these guys for a quote and they were more than happy to come out and price the job!', name: 'Kris J.' },
      { quote: 'Quality workmanship and smooth process from start to finish.', name: 'Jaclyn M.' },
      { quote: 'Everyone on the team was pleasant, none more so than the foreman.', name: 'John H.' },
      { quote: 'It gives me peace of mind.', name: 'Brittany G.' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'Customer quotes that scroll on their own. Hover a quote to read it standing still; the Pause button stops the row for good. With reduced motion the quotes sit still, wrapped and centred.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof QuoteCarousel>;

export const Default: Story = {};
