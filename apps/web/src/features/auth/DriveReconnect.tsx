import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { clearReconnect, useDriveAccess } from '../../stores/drive-access.js';
import { useSignedIn } from '../../stores/session.js';

export function DriveReconnect() {
  const { user } = useSignedIn();
  const client = useQueryClient();
  const reconnect = useDriveAccess((state) => state.reconnect);
  const reconnecting = useMutation({
    mutationFn: () => reconnect!(user.email),
    onSuccess: () => {
      clearReconnect();
      return client.invalidateQueries();
    },
  });
  if (!reconnect) return null;
  return (
    <div role="status" className="space-y-2 border-b border-line bg-marker/20 px-4 py-2 text-sm sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p>Google Drive 連線已過期,重新連接後才能讀取和儲存。</p>
        <Button variant="primary" onClick={() => reconnecting.mutate()} busy={reconnecting.isPending}>
          重新連接
        </Button>
      </div>
      <ErrorNote error={reconnecting.error} />
    </div>
  );
}
