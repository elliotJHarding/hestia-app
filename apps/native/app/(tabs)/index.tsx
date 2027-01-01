import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth, useBrief, useHouse, useHouseholdMembers, useHouseholdStatus, useTodos } from '@meals_client/core';
import { useAreas } from '../../components/hestia/areas';
import { CalendarProposals } from '../../components/hestia/CalendarProposals';
import { BriefCard } from '../../components/review/BriefCard';
import { SuggestedPreferences } from '../../components/preferences/SuggestedPreferences';
import { useDiscoverySuggestion } from '../../components/hestia/DiscoverySuggestion';
import { FlameMark, MicIcon } from '../../components/hestia/icons';
import { HText } from '../../components/hestia/Text';
import { HousePicture } from '../../components/house/HousePicture';
import { QuestionCard } from '../../components/questions/QuestionCard';
import { TodoRow } from '../../components/todos/TodoRow';
import { isOpen, todosForHome } from '../../components/todos/todos';
import { useTodoLinks } from '../../components/todos/useTodoLinks';
import { useIsWide } from '../../components/ui/useIsWide';
import { canListen } from '../../platform/speech';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * Home: the household's own house, what needs the member, and the areas. The first todos of the household's one list show here: the member's
 * own and anyone's, not those that are another member's.
 * The discovery suggestion is the first suggestion. The morning brief is at the top until the
 * member closes it, and a todo that it names is not in the list again. Hestia asks one thing at a time, under it: a
 * question, or else what it can remember. Changes to members' events wait here for approval. Today comes later.
 * On a wide window To do and Areas sit side by side.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const areas = useAreas();
  const agentReady = useHouseholdStatus().data?.agentReady !== false;
  const discoverySuggestion = useDiscoverySuggestion();
  const { data: house } = useHouse();
  const { data: todos } = useTodos();
  const { data: brief } = useBrief();
  const { data: members } = useHouseholdMembers();
  const { aboutOf } = useTodoLinks();
  const inBrief = new Set(brief?.lines.map((line) => line.todoId));
  const open = (todos ?? []).filter(isOpen);
  const unnamed = open.filter((todo) => !inBrief.has(todo.id));
  const shown = todosForHome(unnamed, members?.find((member) => member.you)?.id);
  const more = unnamed.length - shown.length;
  const nothingToDo = shown.length === 0 && unnamed.length === open.length;
  const wide = useIsWide();
  const ask = (how?: { listen: '1' }) =>
    router.push(agentReady ? { pathname: '/chat/[id]', params: { id: 'new', ...how } } : '/agent');
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide]}>
        <View style={styles.header}>
          <View style={styles.greeting}>
            <HText style={styles.date}>{today}</HText>
            <HText accessibilityRole="header" style={styles.title}>Home</HText>
            <View style={styles.ask}>
              <Pressable accessibilityRole="link" onPress={() => ask()} style={styles.agentLine}>
                <FlameMark size={14} filled={false} />
                <HText style={styles.agentText}>
                  {user?.givenName ? `Hi ${user.givenName}. ` : ''}{agentReady ? 'Ask Hestia anything' : 'Connect your agent to start'}
                </HText>
              </Pressable>
              {canListen ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Speak to Hestia"
                  onPress={() => ask({ listen: '1' })}
                  style={({ pressed }) => [styles.mic, pressed && styles.pressed]}
                >
                  <MicIcon color={hestia.colors.ember} />
                </Pressable>
              ) : null}
            </View>
          </View>
          {house?.pictureMadeAt ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open House"
              onPress={() => router.push('/house')}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <HousePicture house={house} width={wide ? 200 : 144} />
            </Pressable>
          ) : null}
        </View>

        <View style={wide ? styles.columns : styles.stack}>
          <View style={[styles.section, wide && styles.todoColumn]}>
            <BriefCard />
            <QuestionCard otherwise={<SuggestedPreferences atMost={1} />} />
            <CalendarProposals />
            {discoverySuggestion}
            <View style={styles.todos}>
              {shown.map((todo) => <TodoRow key={todo.id} todo={todo} about={aboutOf(todo)} />)}
              {nothingToDo ? <HText style={styles.nothing}>Nothing for you to do. Hestia adds todos here.</HText> : null}
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/todos')}
                style={({ pressed }) => [styles.allTodos, pressed && styles.pressed]}
              >
                <HText style={styles.allTodosLabel}>
                  {more > 0 ? `${more} more` : 'All todos'}
                </HText>
              </Pressable>
            </View>
          </View>

          <View style={[styles.section, wide && styles.areasColumn]}>
            <View style={styles.grid}>
              {areas.map((area) => (
                <Pressable
                  key={area.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${area.name}`}
                  onPress={() => router.push(area.href)}
                  style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                >
                  <area.Icon />
                  <View style={styles.tileText}>
                    <HText style={styles.tileName}>{area.name}</HText>
                    <HText style={styles.tileHint} numberOfLines={2}>{area.hint}</HText>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, padding: hestia.gutter, paddingTop: 24, gap: 16 },
  contentWide: { maxWidth: 1040, paddingTop: hestia.spacing.xxl },
  stack: { gap: 16 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: hestia.spacing.xl },
  todoColumn: { flex: 3 },
  areasColumn: { flex: 2 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  greeting: { flexShrink: 1 },
  date: { fontSize: 13, color: hestia.colors.muted },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28, marginTop: 2, marginBottom: 6 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mic: {
    width: 44,
    height: 44,
    borderRadius: hestia.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hestia.colors.emberWash,
  },
  agentLine: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  agentText: { flexShrink: 1, fontSize: 13, color: hestia.colors.muted },
  section: { gap: 8 },
  todos: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  nothing: { paddingVertical: 11, paddingHorizontal: 14, fontSize: 14, color: hestia.colors.muted },
  allTodos: { paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  allTodosLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 60,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  pressed: { opacity: 0.7 },
  tileText: { flexShrink: 1 },
  tileName: { fontFamily: hestia.fonts.semiBold, fontSize: 15 },
  tileHint: { fontSize: 12, color: hestia.colors.muted },
});
