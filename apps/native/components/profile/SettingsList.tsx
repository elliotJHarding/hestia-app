import { Children, Fragment, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { AppText } from '../ui';

/**
 * The parts of a settings screen, as on the Household mockup: each section is one card
 * of rows with no heading, with an optional hint under the card. A row has a title, a detail line and, at the right,
 * a status or a small action.
 */
export function SettingsSection({
  label,
  action,
  hint,
  children,
}: {
  /** For screen readers only: the rows make themselves clear. */
  label: string;
  /** A small action under the rows, for example "See all". */
  action?: ReactNode;
  hint?: string;
  children: ReactNode;
}) {
  const rows = Children.toArray(children);
  return (
    <View role="group" accessibilityLabel={label} style={styles.section}>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={styles.divider} /> : null}
            {row}
          </Fragment>
        ))}
        {action ? <View style={styles.footer}>{action}</View> : null}
      </View>
      {hint ? <AppText variant="caption">{hint}</AppText> : null}
    </View>
  );
}

export function SettingsRow({
  leading,
  title,
  detail,
  trailing,
}: {
  leading?: ReactNode;
  title: ReactNode;
  detail?: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      {leading}
      <View style={styles.text}>
        {typeof title === 'string' ? <AppText variant="bodyStrong">{title}</AppText> : title}
        {detail ? <AppText variant="caption">{detail}</AppText> : null}
      </View>
      {trailing}
    </View>
  );
}

/** A row that holds its own content, for example a short form or a confirmation. */
export function SettingsBlock({ children }: { children: ReactNode }) {
  return <View style={styles.block}>{children}</View>;
}

/**
 * The small action at the right of a row. `outline` starts something (Connect), `text` is a quiet
 * link (Disconnect), and `ember` tints a text action that ends or changes something.
 */
export function RowAction({
  label,
  onPress,
  variant = 'outline',
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'outline' | 'text' | 'ember';
  loading?: boolean;
  disabled?: boolean;
}) {
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        variant === 'outline' && styles.actionOutline,
        (pressed || blocked) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={hestia.colors.inkSoft} />
      ) : (
        <AppText style={[styles.actionLabel, variant === 'ember' && styles.actionEmber]}>{label}</AppText>
      )}
    </Pressable>
  );
}

/** A state at the right of a row, for example "Connected". */
export function RowStatus({ label, ok }: { label: string; ok: boolean }) {
  return <AppText style={[styles.status, { color: ok ? hestia.colors.ok : hestia.colors.muted }]}>{label}</AppText>;
}

const styles = StyleSheet.create({
  section: { gap: hestia.spacing.sm },
  card: {
    backgroundColor: hestia.colors.surface,
    borderColor: hestia.colors.rule,
    borderWidth: 1,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  footer: { alignItems: 'flex-start', paddingVertical: 4, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  divider: { height: 1, backgroundColor: hestia.colors.ruleSoft },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.md,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: hestia.spacing.md,
  },
  text: { flex: 1, gap: 2 },
  block: { gap: hestia.spacing.sm, padding: 14 },
  action: {
    minHeight: 36,
    minWidth: 44,
    paddingHorizontal: hestia.spacing.md,
    borderRadius: hestia.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionOutline: { borderWidth: 1, borderColor: hestia.colors.field },
  actionLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 13, color: hestia.colors.ink },
  actionEmber: { color: hestia.colors.emberDeep },
  status: { fontFamily: hestia.fonts.semiBold, fontSize: 13 },
  dimmed: { opacity: 0.6 },
});
