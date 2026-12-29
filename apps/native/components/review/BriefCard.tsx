import { useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useBrief, useCloseBrief, type BriefLine } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { useAreas } from '../hestia/areas';
import { ChevronIcon, FlameMark } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { TextButton } from '../questions/AnswerForm';

/** What Hestia says this morning, at the top of Home. It goes when the member closes it, or when the day ends. */
export function BriefCard() {
  const { data: brief, refetch } = useBrief();
  const close = useCloseBrief();
  const openerOf = useOpenerOf();

  // The brief comes while the app is in memory, and the tabs keep Home mounted.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  if (!brief || brief.lines.length === 0) return null;
  return (
    <View role="group" accessibilityLabel="From Hestia this morning" style={styles.card}>
      <View style={styles.flame}><FlameMark size={16} /></View>
      <View style={styles.lines}>
        {brief.lines.map((line) => <Line key={line.text} line={line} onPress={openerOf(line)} />)}
        <TextButton label="Got it" onPress={() => close.mutate()} />
      </View>
    </View>
  );
}

function Line({ line, onPress }: { line: BriefLine; onPress?: () => void }) {
  const words = (
    <View style={styles.words}>
      <HText style={styles.text}>{line.text}</HText>
      {line.onlyYou ? <HText style={styles.onlyYou}>Only you see this</HText> : null}
    </View>
  );
  if (!onPress) return <View style={styles.line}>{words}</View>;
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
      {words}
      <ChevronIcon />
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

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    paddingHorizontal: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  flame: { width: 16, paddingTop: 7 },
  lines: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  words: { flex: 1, minWidth: 0 },
  text: { fontSize: 15, lineHeight: 21 },
  onlyYou: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
