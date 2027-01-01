import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useAcceptPreference, usePreferences, useRemovePreference, type Preference } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { FlameMark } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { messageOf } from '../profile/messageOf';
import { TextButton } from '../questions/AnswerForm';

/** What Hestia thinks the members like. It follows one only after a member says yes. atMost: show only so many. */
export function SuggestedPreferences({ atMost }: { atMost?: number }) {
  const { data: preferences = [], refetch } = usePreferences();

  // Hestia suggests while the app is open, and the tabs keep Home in memory.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  return preferences
    .filter(({ status }) => status === 'SUGGESTED')
    .slice(0, atMost)
    .map((suggestion) => <Suggestion key={suggestion.id} suggestion={suggestion} />);
}

function Suggestion({ suggestion }: { suggestion: Preference }) {
  const accept = useAcceptPreference();
  const remove = useRemovePreference();
  const busy = accept.isPending || remove.isPending;
  const error = accept.error ?? remove.error;
  return (
    <View role="group" accessibilityLabel="Should Hestia remember this?" style={styles.card}>
      <View style={styles.flame}><FlameMark size={16} /></View>
      <View style={styles.words}>
        <HText style={styles.title}>Remember this? “{suggestion.text}”</HText>
        <HText style={styles.basis}>{suggestion.basis}</HText>
        <View style={styles.choices}>
          <TextButton label="Yes, remember" onPress={() => !busy && accept.mutate(suggestion.id)} />
          <TextButton muted label="No" onPress={() => !busy && remove.mutate(suggestion.id)} />
        </View>
        {error ? <HText accessibilityRole="alert" style={styles.error}>{messageOf(error, 'That did not save. Try again.')}</HText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 14,
    paddingBottom: 4,
    paddingHorizontal: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  flame: { width: 16, paddingTop: 3 },
  words: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  basis: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  choices: { flexDirection: 'row', gap: 24 },
  error: { paddingBottom: 8, fontSize: 13, color: hestia.colors.problem },
});
