import { ChatScreen } from '../../../components/hestia/ChatScreen';

/** A chat in the Chat tab. The tab bar is below it, so the screen leaves out the bottom edge. */
export default function TabChatScreen() {
  return <ChatScreen backLabel="Chat" backHref="/chat" edges={['top', 'left', 'right']} />;
}
