import { useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { dueDate, type DueTone } from './dates';
import { ChevronIcon, FlameMark } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/**
 * A card of one item, as the vehicle cards in the Cars mockup: a title line, then label and value rows.
 * With onPress, the title line opens the item, for example to edit it.
 */
export function ItemCard({
  title, subtitle, aside, onPress, accessibilityHint, children,
}: {
  title: string;
  subtitle?: string | null;
  aside?: string | null;
  onPress?: () => void;
  accessibilityHint?: string;
  children?: ReactNode;
}) {
  const heading = (
    <>
      <View style={styles.headText}>
        <HText style={styles.title}>{title}</HText>
        {subtitle ? <HText style={styles.subtitle}>{subtitle}</HText> : null}
      </View>
      {aside ? <HText style={styles.subtitle}>{aside}</HText> : null}
    </>
  );
  return (
    <View style={styles.card}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={accessibilityHint}
          onPress={onPress}
          style={({ pressed }) => [styles.head, pressed && styles.pressed]}
        >
          {heading}
        </Pressable>
      ) : (
        <View style={styles.head}>{heading}</View>
      )}
      {children}
    </View>
  );
}

const toneStyle: Record<DueTone, object> = {
  overdue: { fontFamily: hestia.fonts.bold, color: hestia.colors.emberInk },
  soon: { fontFamily: hestia.fonts.bold, color: hestia.colors.emberDeep },
  later: { color: hestia.colors.inkSoft },
};

/** One label and value row in a card. A link row shows its value in ember with a chevron. */
export function FieldRow({
  label, value, tone = 'later', onPress,
}: {
  label: string;
  value: string;
  tone?: DueTone;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <HText style={styles.label}>{label}</HText>
        <View style={styles.linkValue}>
          <HText style={styles.link}>{value}</HText>
          <ChevronIcon size={14} />
        </View>
      </Pressable>
    );
  }
  return (
    <View style={styles.row}>
      <HText style={styles.label}>{label}</HText>
      <HText style={[styles.value, toneStyle[tone]]}>{value}</HText>
    </View>
  );
}

/** A row for a due date: soon is bold ember with "in N days"; past says it is overdue. */
export function DueRow({ label, date, extra }: { label: string; date: string | null; extra?: string | null }) {
  if (!date && !extra) return null;
  const due = date ? dueDate(date) : null;
  const value = [due?.text, extra].filter(Boolean).join(' or ');
  return <FieldRow label={label} value={value} tone={due?.tone ?? 'later'} />;
}

/** The empty state of an area: what to add, and a way to ask Hestia about it instead. */
export function EmptyArea({ areaKey, text }: { areaKey: string; text: string }) {
  const router = useRouter();
  return (
    <View style={[styles.card, styles.empty]}>
      <HText style={styles.emptyText}>{text}</HText>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: areaKey } })}
        style={styles.ask}
      >
        <FlameMark size={14} filled={false} />
        <HText style={styles.link}>Ask Hestia to fill it in</HText>
      </Pressable>
    </View>
  );
}

/**
 * An in-app confirm for a delete: no browser dialog. The first press asks; the second deletes.
 */
export function DeleteButton({ label, onConfirm, busy }: { label: string; onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setAsking(true)} style={styles.deleteRow}>
        <HText style={styles.deleteLabel}>{label}</HText>
      </Pressable>
    );
  }
  return (
    <View style={styles.confirm}>
      <HText style={styles.confirmText}>This cannot be undone.</HText>
      <View style={styles.confirmButtons}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: Boolean(busy), disabled: Boolean(busy) }}
          disabled={busy}
          onPress={onConfirm}
          style={({ pressed }) => [styles.confirmDelete, (pressed || busy) && styles.pressed]}
        >
          <HText style={styles.confirmDeleteLabel}>{busy ? 'Deleting…' : 'Delete'}</HText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setAsking(false)} style={styles.confirmCancel}>
          <HText style={styles.confirmCancelLabel}>Cancel</HText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: hestia.spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  headText: { flexShrink: 1 },
  title: { fontFamily: hestia.fonts.bold, fontSize: 16 },
  subtitle: { fontSize: 12, color: hestia.colors.muted },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: hestia.spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 44,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  label: { fontSize: 14 },
  value: { flexShrink: 1, fontSize: 14, textAlign: 'right' },
  linkValue: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  empty: { paddingVertical: 12, paddingHorizontal: 14, gap: hestia.spacing.sm },
  emptyText: { fontSize: 14, color: hestia.colors.muted },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  deleteRow: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  deleteLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberInk },
  confirm: {
    gap: hestia.spacing.sm,
    padding: 12,
    backgroundColor: hestia.colors.emberWash,
    borderRadius: hestia.radius.card,
  },
  confirmText: { fontSize: 14, color: hestia.colors.emberInk },
  confirmButtons: { flexDirection: 'row', gap: hestia.spacing.sm },
  confirmDelete: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.emberInk,
  },
  confirmDeleteLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  confirmCancel: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    borderWidth: 1,
    borderColor: hestia.colors.emberRule,
  },
  confirmCancelLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberInk },
  pressed: { opacity: 0.7 },
});
