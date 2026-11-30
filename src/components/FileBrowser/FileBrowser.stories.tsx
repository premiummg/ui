import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { FileBrowser, type FileBrowserListing } from './FileBrowser';

const meta: Meta<typeof FileBrowser> = {
  title: 'Components/FileBrowser',
  component: FileBrowser,
};
export default meta;

type Story = StoryObj<typeof FileBrowser>;

const ROOT: FileBrowserListing = {
  folderId: null, readOnly: false, canUpload: true, crumbs: [],
  folders: [
    { id: 'plans', name: 'Plans', count: 3, canEdit: true, createdByName: 'Ana Ruiz' },
    { id: 'auto', name: 'Purchase orders', count: 2, readOnly: true, canEdit: false },
  ],
  files: [
    { id: 'f1', name: 'contract.pdf', size: 245000, createdAt: '2026-11-30', addedByName: 'Ana Ruiz', canEdit: true, previewable: true },
    { id: 'f2', name: 'budget.xlsx', size: 3100000, createdAt: '2026-11-28', addedByName: 'Mo Lee', canEdit: false, previewable: false },
  ],
};
const PLANS: FileBrowserListing = { folderId: 'plans', readOnly: false, canUpload: true, crumbs: [{ id: 'plans', name: 'Plans' }], folders: [], files: [] };

// Everything answers at once and changes nothing: enough to see every state and dialog.
export const ProjectAttachments: Story = {
  render: () => {
    function Demo() {
      const [listing, setListing] = useState(ROOT);
      const done = async () => {};
      return (
        <FileBrowser
          listing={listing}
          loading={false}
          failed={false}
          onOpenFolder={id => setListing(id === 'plans' ? PLANS : ROOT)}
          onChanged={done}
          onUploadBatch={async b => ({ files: b.files.length })}
          getFile={async () => new Blob(['demo'], { type: 'text/plain' })}
          getZip={async () => ({ blob: new Blob(['zip']), fileName: 'attachments.zip' })}
          createFolder={done}
          rename={done}
          move={done}
          loadFolderTree={async () => [{ id: 'plans', parentId: null, name: 'Plans' }]}
          folderSummary={async () => ({ files: 3, folders: 0, canDelete: true })}
          remove={done}
        />
      );
    }
    return <Demo />;
  },
};
