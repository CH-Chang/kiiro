import type { LedgerView, MemberView } from '@kiiro/core';
import { UserMinus, UserPlus } from '../../shared/ui/icons.js';
import { useState } from 'react';
import { useAction, useMembers } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { Select, type SelectOption } from '../../shared/ui/Select.js';
import { useSignedIn } from '../../stores/session.js';

const roleNames = { owner: '擁有者', editor: '可以記帳', viewer: '只能查看' };

type AssignableRole = 'editor' | 'viewer';

const assignableRoles: SelectOption<AssignableRole>[] = [
  { value: 'editor', label: roleNames.editor },
  { value: 'viewer', label: roleNames.viewer },
];

type RoleChange = { member: MemberView; role: AssignableRole | 'owner' };

export function MembersPanel({ ledger }: { ledger: LedgerView }) {
  const { user } = useSignedIn();
  const members = useMembers(ledger.id);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<MemberView | null>(null);
  const [transferring, setTransferring] = useState<MemberView | null>(null);
  const [draft, setDraft] = useState({ email: '', role: 'editor' as AssignableRole });
  const isOwner = ledger.role === 'owner';

  const add = useAction((api) => api.ledgers.addMember(ledger.id, draft), () => {
    setAdding(false);
    setDraft({ email: '', role: 'editor' });
  });
  const change = useAction(
    async (api, { member, role }: RoleChange) => {
      if (role === 'owner') await api.ledgers.transferOwnership(ledger.id, member.userId);
      else await api.ledgers.changeRole(ledger.id, member.userId, role);
    },
    () => setTransferring(null),
  );
  const remove = useAction((api, member: MemberView) => api.ledgers.removeMember(ledger.id, member.userId), () => setRemoving(null));
  const leaving = removing?.userId === user.id;

  return (
    <Panel
      title="成員"
      action={
        isOwner && (
          <Button onClick={() => setAdding(true)}>
            <UserPlus size={16} aria-hidden />
            邀請成員
          </Button>
        )
      }
    >
      <QueryView query={members}>
        {(list) => (
          <ul className="divide-y divide-line">
            {list.map((member) => {
              const self = member.userId === user.id;
              return (
                <li key={member.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate font-medium">
                      {member.name}
                      {self && '(你)'}
                    </p>
                    {member.accepted === false ? (
                      <p className="text-sm text-muted">等待對方同意</p>
                    ) : (
                      member.email && <p className="truncate text-sm text-muted">{member.email}</p>
                    )}
                  </div>
                  {isOwner && member.role !== 'owner' ? (
                    <Select
                      aria-label={`${member.name} 的權限`}
                      options={member.accepted === false ? assignableRoles : [...assignableRoles, { value: 'owner', label: '轉移擁有權' }]}
                      value={member.role}
                      disabled={change.isPending}
                      onChange={(role) => {
                        if (role === 'owner') setTransferring(member);
                        else change.mutate({ member, role });
                      }}
                      className="w-28"
                    />
                  ) : (
                    <span className="text-sm">{roleNames[member.role]}</span>
                  )}
                  {member.role !== 'owner' && (isOwner || self) && (
                    <IconButton label={self ? '退出帳本' : `移除 ${member.name}`} onClick={() => setRemoving(member)}>
                      <UserMinus size={18} />
                    </IconButton>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </QueryView>
      {!transferring && <ErrorNote error={change.error} />}

      {adding && (
        <FormDialog
          title="邀請成員"
          submitLabel="邀請"
          busy={add.isPending}
          error={add.error}
          onClose={() => setAdding(false)}
          onSubmit={() => add.mutate()}
        >
          <TextField
            label="Google 帳號 Email"
            hint="對方登入後要按「加入」,才看得到帳本"
            type="email"
            required
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          />
          <SelectField label="權限" options={assignableRoles} value={draft.role} onChange={(role) => setDraft({ ...draft, role })} />
        </FormDialog>
      )}
      {removing && (
        <FormDialog
          title={leaving ? '退出帳本' : `移除 ${removing.name}`}
          submitLabel={leaving ? '退出' : '移除'}
          danger
          busy={remove.isPending}
          error={remove.error}
          onClose={() => setRemoving(null)}
          onSubmit={() => remove.mutate(removing)}
        >
          <p>已記錄的支出會留在帳本。{leaving ? '之後需要新的邀請才能再加入。' : '邀請碼會同時更換。'}</p>
        </FormDialog>
      )}
      {transferring && (
        <FormDialog
          title="轉移擁有權"
          submitLabel="轉移"
          danger
          busy={change.isPending}
          error={change.error}
          onClose={() => setTransferring(null)}
          onSubmit={() => change.mutate({ member: transferring, role: 'owner' })}
        >
          <p>{transferring.name} 會成為擁有者,你會改為可以記帳的成員。</p>
        </FormDialog>
      )}
    </Panel>
  );
}
