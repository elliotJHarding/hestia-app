import { Pressable, StyleSheet, View } from 'react-native';
import {
  useCalendarProposals,
  useDecideCalendarProposal,
  type CalendarEventTime,
  type CalendarProposal,
} from '@meals_client/core';
import { messageOf } from '../profile/messageOf';
import { FlameMark } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/** The changes to members' own events that Hestia wants to make. Nothing changes until a member approves. */
export function CalendarProposals() {
  const { data: proposals = [] } = useCalendarProposals();
  const decide = useDecideCalendarProposal();
  return (
    <>
      {decide.isError ? <HText style={styles.error}>{messageOf(decide.error, 'That did not work. Try again.')}</HText> : null}
      {proposals.map((proposal) => (
        <View key={proposal.id} style={styles.card}>
          <View style={styles.heading}>
            <FlameMark size={14} />
            <HText style={styles.title}>
              {proposal.kind === 'CANCEL' ? `Cancel “${proposal.title}”?` : `Change “${proposal.title}”?`}
            </HText>
          </View>
          <HText style={styles.text}>{`${proposal.calendar}, ${describeTime(proposal.time)}`}</HText>
          {changesOf(proposal).map((change) => (
            <HText key={change} style={styles.change}>{change}</HText>
          ))}
          {proposal.reason ? <HText style={styles.reason}>{`Why: ${proposal.reason}`}</HText> : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={decide.isPending}
              onPress={() => decide.mutate({ id: proposal.id, decision: 'approve' })}
              style={({ pressed }) => [styles.action, styles.approve, (pressed || decide.isPending) && styles.dimmed]}
            >
              <HText style={styles.approveLabel}>{proposal.kind === 'CANCEL' ? 'Cancel event' : 'Approve'}</HText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={decide.isPending}
              onPress={() => decide.mutate({ id: proposal.id, decision: 'decline' })}
              style={({ pressed }) => [styles.action, (pressed || decide.isPending) && styles.dimmed]}
            >
              <HText style={styles.declineLabel}>Leave it</HText>
            </Pressable>
          </View>
        </View>
      ))}
    </>
  );
}

function changesOf({ newTime, newTitle, newCalendar, newLocation, newNotes }: CalendarProposal): string[] {
  return [
    newTime && `New time: ${describeTime(newTime)}`,
    newTitle && `New title: ${newTitle}`,
    newCalendar && `Move to: ${newCalendar}`,
    newLocation && `New place: ${newLocation}`,
    newNotes && `New notes: ${newNotes}`,
  ].filter((change): change is string => Boolean(change));
}

function describeTime({ allDay, start, end }: CalendarEventTime): string {
  const from = new Date(start);
  const to = new Date(end);
  const sameDay = from.toDateString() === to.toDateString();
  if (allDay) {
    return sameDay ? dayOf(from) : `${dayOf(from)} to ${dayOf(to)}`;
  }
  return `${dayOf(from)}, ${timeOf(from)} to ${sameDay ? '' : `${dayOf(to)}, `}${timeOf(to)}`;
}

function dayOf(date: Date): string {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function timeOf(date: Date): string {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
    backgroundColor: hestia.colors.emberWash,
    borderWidth: 1,
    borderColor: hestia.colors.emberRule,
    borderRadius: hestia.radius.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flexShrink: 1, fontFamily: hestia.fonts.semiBold, fontSize: 15, color: hestia.colors.emberInk },
  text: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  change: { fontFamily: hestia.fonts.semiBold, fontSize: 14, lineHeight: 20, color: hestia.colors.ink },
  reason: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.emberDeep },
  actions: { flexDirection: 'row', gap: hestia.spacing.sm, marginTop: 4 },
  action: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: hestia.radius.control },
  approve: { backgroundColor: hestia.colors.ember },
  approveLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  declineLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  dimmed: { opacity: 0.7 },
});
