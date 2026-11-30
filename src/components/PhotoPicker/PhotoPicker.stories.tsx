import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { PhotoPicker } from './PhotoPicker';

const meta: Meta<typeof PhotoPicker> = {
  title: 'Components/PhotoPicker',
  component: PhotoPicker,
};
export default meta;

type Story = StoryObj<typeof PhotoPicker>;

// A person's photo: round, with the initials until one is picked.
export const Person: Story = {
  render: () => {
    function Demo() {
      const [file, setFile] = useState<File | null>(null);
      return <PhotoPicker name="Ana Ruiz" value={file} onChange={setFile} />;
    }
    return <Demo />;
  },
};

// Equipment that already has a photo saved: a rounded square, with Remove for the saved one.
export const EquipmentWithPhoto: Story = {
  render: () => {
    function Demo() {
      const [file, setFile] = useState<File | null>(null);
      const [current, setCurrent] = useState<string | null>('https://picsum.photos/seed/pump/400');
      return <PhotoPicker name="Pump - Scellant" shape="tile" size={160} value={file} onChange={setFile} currentSrc={current} onRemoveCurrent={() => setCurrent(null)} />;
    }
    return <Demo />;
  },
};
