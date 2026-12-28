import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAgentConnection, useDisconnectAgent, type AgentConnection } from '@meals_client/core';
import { AppText } from '../ui';
import { messageOf } from './messageOf';
import { RowAction, SettingsBlock, SettingsRow, SettingsSection } from './SettingsList';

/** The household's own agent: whether it works, and the way to let it go. */
export function AgentSection() {
  const router = useRouter();
  const { data: agent } = useAgentConnection();
  const disconnect = useDisconnectAgent();
  const [sure, setSure] = useState(false);
  if (!agent) return null;


  return (
    <SettingsSection label="Your agent">
      <SettingsRow
        title="Your agent"
        detail={disconnect.isError ? messageOf(disconnect.error, 'That didn’t work. Please try again.') : detailOf(agent)}
        trailing={<RowAction label={agent.state === 'NONE' ? 'Connect' : 'Open'} onPress={() => router.push('/agent')} />}
      />
      {agent.state === 'NONE' ? null : sure ? (
        <SettingsBlock>
          <AppText variant="body">Chat won’t work for your household until you connect an agent again.</AppText>
          <RowAction
            label="Disconnect agent"
            variant="ember"
            loading={disconnect.isPending}
            onPress={() => disconnect.mutate(undefined, { onSettled: () => setSure(false) })}
          />
          <RowAction label="Cancel" variant="text" onPress={() => setSure(false)} />
        </SettingsBlock>
      ) : (
        <SettingsRow
          title="Disconnect agent"
          detail="This revokes its access to Hestia."
          trailing={<RowAction label="Disconnect" variant="ember" onPress={() => setSure(true)} />}
        />
      )}
    </SettingsSection>
  );
}

function detailOf({ state, address, problem }: AgentConnection): string {
  switch (state) {
    case 'NONE':
      return 'Not connected';
    case 'WAITING':
      return 'Waiting for your agent';
    case 'SETTING_UP':
      return 'Waiting for its address';
    case 'CHECKING':
      return 'Testing connection…';
    case 'FAILED':
      return problem ?? 'Connection failed';
    case 'CONNECTED':
      return `Connected${address ? ` to ${new URL(address).host}` : ''}`;
  }
}
