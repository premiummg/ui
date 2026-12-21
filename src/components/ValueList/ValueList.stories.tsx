import type { Meta, StoryObj } from '@storybook/react';
import { FiShield, FiTrendingUp, FiUsers } from 'react-icons/fi';
import { ValueList } from './ValueList';

const meta: Meta<typeof ValueList> = {
  title: 'Components/ValueList',
  component: ValueList,
  args: {
    items: [
      { name: 'Respect', body: 'Treat everyone with dignity.', icon: <FiUsers /> },
      { name: 'Protect', body: 'Keep every person safe, on site and off site.', icon: <FiShield /> },
      { name: 'Excel', body: 'Deliver our best, then make it better every time.', icon: <FiTrendingUp /> },
    ],
  },
  parameters: {
    docs: {
      description: {
        component: 'Core values as rows, after the Vision · Mission · Values sheet. Hover a row to see it answer.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof ValueList>;

export const Default: Story = {};

export const Unnumbered: Story = { args: { numbered: false } };
