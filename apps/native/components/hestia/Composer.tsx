import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { contentColumn, hestia } from '../../theme/hestia';
import { SendIcon } from './icons';

/** The bar at the foot of a chat, or of a todo: a message to Hestia, and Send. */
export function Composer({ placeholder, value, onChange, onSend, busy }: {
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  busy: boolean;
}) {
  const canSend = value.trim().length > 0 && !busy;
  return (
    <View style={styles.bar}>
      <View style={styles.composer}>
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={hestia.colors.muted}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSend}
          onKeyPress={(event) => {
            // On the web a multiline box takes Enter as a new line: send instead, unless Shift is down.
            const key = event.nativeEvent as { key: string; shiftKey?: boolean };
            if (Platform.OS === 'web' && key.key === 'Enter' && !key.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          submitBehavior="submit"
          returnKeyType="send"
          multiline
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={onSend}
          style={[styles.send, !canSend && styles.sendDisabled]}
        >
          <SendIcon />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, borderTopColor: hestia.colors.rule, backgroundColor: hestia.colors.surface },
  composer: { ...contentColumn, flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 10, paddingHorizontal: 12 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 11,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.paper,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
});
