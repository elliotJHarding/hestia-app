import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import {
  useAuth,
  useCreateFamilyGroup,
  useFamilyGroup,
  useJoinFamilyGroup,
} from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { AppText, TextField } from '../ui';
import { Avatar } from './Avatar';
import { RowAction, SettingsBlock, SettingsRow, SettingsSection } from './SettingsList';

type Mode = 'idle' | 'join';

/**
 * The household's members, you first, plus invite by code and join by code. The server
 * calls the household a family group, so the hooks keep that name.
 *
 * Server state comes entirely from core: useFamilyGroup maps "no group" to
 * null (so members = group?.users ?? []), useCreateFamilyGroup lazily mints a
 * group on first invite and seeds the cache, useJoinFamilyGroup joins by code
 * and seeds the cache — the list here updates without any local group state.
 *
 * Native differs from web in one place by necessity: web copies a
 * `${origin}/join/{uuid}` deep link to the clipboard, but native has no web
 * origin configured (config carries only the API host) and the join deep link
 * is Phase 7. So invite shares the group code via the OS share sheet; the
 * recipient pastes it into the join field below — the same code-based flow the
 * server already backs, with no new dependency or unbuilt deep link.
 */
export function FamilyGroupSection() {
  const { user } = useAuth();
  const { data: group, isError } = useFamilyGroup();
  const createFamilyGroup = useCreateFamilyGroup();
  const joinFamilyGroup = useJoinFamilyGroup();

  const [mode, setMode] = useState<Mode>('idle');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  const onInvite = async () => {
    // A group only exists once invited; create one on first invite. The create
    // mutation returns the new group's uuid and seeds the cache.
    const uuid = group?.uuid ?? (await createFamilyGroup.mutateAsync());
    if (!uuid) return;
    await Share.share({
      message: `Join my household on Hestia with this code: ${uuid}`,
    });
  };

  const onJoin = async () => {
    const code = joinCode.trim();
    if (!code) return;
    setJoinError(null);
    try {
      await joinFamilyGroup.mutateAsync(code);
      setJoinCode('');
      setMode('idle');
    } catch {
      setJoinError('That code did not work. Check it and try again.');
    }
  };

  const cancelJoin = () => {
    setMode('idle');
    setJoinCode('');
    setJoinError(null);
  };

  const others = (group?.users ?? []).filter((member) => member.name !== user?.name);

  return (
    <SettingsSection
      label="Members"
      hint={isError ? 'Could not load your household.' : 'Each member connects only their own calendar and inbox.'}
    >
      <MemberRow name={user?.name} pictureUrl={user?.pictureUrl} isYou />
      {others.map((member, index) => (
        <MemberRow key={member.name ?? index} name={member.name} pictureUrl={member.pictureUrl} />
      ))}
      {mode === 'idle' ? (
        <View style={styles.inviteRow}>
          <RowAction label="Invite someone" variant="ember" onPress={onInvite} loading={createFamilyGroup.isPending} />
          <RowAction label="Join with a code" variant="text" onPress={() => setMode('join')} />
        </View>
      ) : (
        <SettingsBlock>
          <TextField
            placeholder="Paste an invite code"
            value={joinCode}
            onChangeText={setJoinCode}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            error={joinError ?? undefined}
          />
          <View style={styles.joinButtons}>
            <RowAction label="Cancel" variant="text" onPress={cancelJoin} />
            <RowAction
              label="Join"
              onPress={onJoin}
              loading={joinFamilyGroup.isPending}
              disabled={joinCode.trim() === ''}
            />
          </View>
        </SettingsBlock>
      )}
    </SettingsSection>
  );
}

function MemberRow({ name, pictureUrl, isYou = false }: { name?: string; pictureUrl?: string; isYou?: boolean }) {
  return (
    <SettingsRow
      leading={<Avatar pictureUrl={pictureUrl} name={name} size={36} />}
      title={
        <AppText variant="bodyStrong">
          {name ?? 'Member'}
          {isYou ? <AppText variant="body" color="muted"> · you</AppText> : null}
        </AppText>
      }
    />
  );
}

const styles = StyleSheet.create({
  inviteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: hestia.spacing.xs,
    paddingVertical: hestia.spacing.xs,
  },
  joinButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: hestia.spacing.sm,
  },
});
