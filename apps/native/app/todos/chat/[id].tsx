import { ChatScreen } from '../../../components/hestia/ChatScreen';

/** A member's chat about a todo. It opens on top of the todo, so that Back returns there. */
export default function TodoChatScreen() {
  return <ChatScreen backLabel="Todo" backHref="/todos" edges={['top', 'left', 'right', 'bottom']} />;
}
