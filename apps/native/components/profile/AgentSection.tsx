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
          <AppText variant="body">Hestia won’t be able to answer anyone here until you connect an agent again.</AppText>
          <RowAction
            label="Disconnect it"
            variant="ember"
            loading={disconnect.isPending}
            onPress={() => disconnect.mutate(undefined, { onSettled: () => setSure(false) })}
          />
          <RowAction label="Keep it" variant="text" onPress={() => setSure(false)} />
        </SettingsBlock>
      ) : (
        <SettingsRow
          title="Disconnect your agent"
          detail="Its keys stop working straight away. Connect it again to get new ones."
          trailing={<RowAction label="Disconnect" variant="ember" onPress={() => setSure(true)} />}
        />
      )}
    </SettingsSection>
  );
}

function detailOf({ state, address, problem }: AgentConnection): string {
  switch (state) {
    case 'NONE':
      return 'Hestia needs one to answer you. It can run anywhere.';
    case 'WAITING':
      return 'Waiting for it to use the code.';
    case 'SETTING_UP':
      return 'It has its keys. Waiting for its address.';
    case 'CHECKING':
      return 'Testing the connection…';
    case 'FAILED':
      return problem ?? 'Something isn’t right with the connection.';
    case 'CONNECTED':
      return `Connected${address ? ` at ${new URL(address).host}` : ''}.`;
  }
}
