import { useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useBrief, useCloseBrief, useTodos, type BriefLine } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { useAreas } from '../hestia/areas';
import { rowDate } from '../hestia/dates';
import { FlameMark, PrivateIcon } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { isOpen } from '../todos/todos';

/**
 * What Hestia says this morning, at the top of Home. It goes when the member closes it, or when the day ends. Its
 * words and dates line up with those of the todos below it.
 */
export function BriefCard() {
  const { data: brief, refetch } = useBrief();
  const { data: todos = [] } = useTodos();
  const close = useCloseBrief();
  const openerOf = useOpenerOf();

  // The brief comes while the app is in memory, and the tabs keep Home mounted.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const isSettled = ({ todoId }: BriefLine) => todos.some((todo) => todo.id === todoId && !isOpen(todo));
  const lines = (brief?.lines ?? []).filter((line) => !isSettled(line));
  if (lines.length === 0) return null;
  return (
    <View role="group" accessibilityLabel="From Hestia this morning" style={styles.card}>
      <View style={styles.flame}><FlameMark size={16} /></View>
      {lines.map((line, index) => (
        <Line key={`${line.subject} ${index}`} line={line} first={index === 0} onPress={openerOf(line)} />
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => close.mutate()}
        style={({ pressed }) => [styles.close, styles.ruled, pressed && styles.pressed]}
      >
        <HText style={styles.closeLabel}>Got it</HText>
      </Pressable>
    </View>
  );
}

function Line({ line, first, onPress }: { line: BriefLine; first: boolean; onPress?: () => void }) {
  const date = line.date ? rowDate(line.date) : null;
  return (
    <Pressable
      accessibilityRole={onPress ? 'link' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.line, !first && styles.ruled, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <HText style={styles.subject}>{line.subject}</HText>
        {line.onlyYou ? (
          <View role="img" accessibilityLabel="Only you see this" style={styles.onlyYou}><PrivateIcon /></View>
        ) : null}
        {date ? <HText style={[styles.date, styles[date.tone]]}>{date.text}</HText> : null}
      </View>
      {line.detail ? <HText style={styles.detail}>{line.detail}</HText> : null}
    </Pressable>
  );
}

/** Opens what a line is about: its todo, or else its area. */
function useOpenerOf() {
  const router = useRouter();
  const areas = useAreas();
  return ({ todoId, area }: BriefLine): (() => void) | undefined => {
    if (todoId) return () => router.push({ pathname: '/todos/[id]', params: { id: todoId } });
    const href = areas.find(({ key }) => key === area)?.href;
    return href ? () => router.push(href) : undefined;
  };
}

/** Where the words of a todo start, after its round check. */
const WORDS_START = 46;

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  flame: { position: 'absolute', top: 12, left: 0, width: WORDS_START, alignItems: 'center' },
  line: { marginLeft: WORDS_START, paddingVertical: 10, paddingRight: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  ruled: { borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  subject: { flex: 1, minWidth: 0, fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 21 },
  detail: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  onlyYou: { height: 21, justifyContent: 'center' },
  date: { fontSize: 13, lineHeight: 21 },
  plain: { color: hestia.colors.muted },
  soon: { color: hestia.colors.emberDeep },
  problem: { color: hestia.colors.problem },
  close: { minHeight: 44, justifyContent: 'center', marginLeft: WORDS_START },
  closeLabel: { fontFamily: hestia.fonts.medium, fontSize: 14, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
