import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { AppText } from './AppText';

/** Centred spinner for the short time while a screen's query resolves. */
export function LoadingState() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={hestia.colors.muted} />
    </View>
  );
}

type EmptyStateProps = {
  /** What is absent, for example "No meals planned yet." */
  title: string;
  /** Optional one line on how to fill it. */
  message?: string;
  /** Optional action (for example a Button) below the message. */
  children?: ReactNode;
};

/** Centred placeholder for a screen or list with no data. */
export function EmptyState({ title, message, children }: EmptyStateProps) {
  return (
    <View style={styles.center}>
      <AppText variant="subheading" style={styles.text}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="caption" style={[styles.text, styles.message]}>
          {message}
        </AppText>
      ) : null}
      {children ? <View style={styles.action}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: hestia.spacing.xxl },
  text: { textAlign: 'center' },
  message: { marginTop: hestia.spacing.sm },
  action: { marginTop: hestia.spacing.xl, gap: hestia.spacing.sm, alignItems: 'center' },
});
