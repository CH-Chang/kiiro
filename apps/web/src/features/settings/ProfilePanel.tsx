import { useState, type FormEvent } from 'react';
import { useAction } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { useSession, useSignedIn } from '../../stores/session.js';

export function ProfilePanel() {
  const { user } = useSignedIn();
  const setUser = useSession((state) => state.setUser);
  const [name, setName] = useState(user.name);
  const renaming = useAction((api) => api.users.rename(name), setUser);

  const rename = (event: FormEvent) => {
    event.preventDefault();
    renaming.mutate();
  };

  return (
    <Panel title="個人資料">
      <form onSubmit={rename} className="space-y-4">
        <p className="break-all text-sm text-muted">{user.email}</p>
        <TextField label="顯示名稱" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
        <ErrorNote error={renaming.error} />
        <Button type="submit" busy={renaming.isPending} disabled={name.trim() === user.name}>
          儲存名稱
        </Button>
      </form>
    </Panel>
  );
}
