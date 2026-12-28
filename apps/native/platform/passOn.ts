import { Share } from 'react-native';

/** On a phone, the share sheet can send the message straight to the chat with the agent, or copy it. */
export const PASS_ON_LABEL = 'Send it to my agent';

export async function passOn(message: string): Promise<void> {
  await Share.share({ message });
}
