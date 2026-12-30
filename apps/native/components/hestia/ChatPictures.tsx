import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useChatPicture } from '@meals_client/core';
import { CloseIcon } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/** The pictures of one message, above its words. One picture is large, and several make a grid of two columns. */
export function PictureGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/** A picture that the server keeps. A press opens it full screen. */
export function SentPicture({ chatId, id, alone }: { chatId: string; id: string; alone: boolean }) {
  const { data: uri, isError, refetch } = useChatPicture(chatId, id);
  if (uri) return <PictureTile uri={uri} alone={alone} />;
  return (
    <Pressable
      accessibilityRole={isError ? 'button' : undefined}
      disabled={!isError}
      onPress={() => refetch()}
      style={[styles.tile, alone && styles.large]}
    >
      {isError ? <HText style={styles.retry}>Couldn’t load. Try again.</HText> : <ActivityIndicator color={hestia.colors.muted} />}
    </Pressable>
  );
}

export function PictureTile({ uri, alone }: { uri: string; alone: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel="Open the picture" onPress={() => setOpen(true)}>
        <Image accessibilityIgnoresInvertColors source={{ uri }} resizeMode="cover" style={[styles.tile, alone && styles.large]} />
      </Pressable>
      {open ? <FullPicture uri={uri} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function FullPicture({ uri, onClose }: { uri: string; onClose: () => void }) {
  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.full}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close the picture" hitSlop={8} onPress={onClose} style={styles.close}>
            <CloseIcon size={22} />
          </Pressable>
          <Image accessibilityIgnoresInvertColors source={{ uri }} resizeMode="contain" style={styles.whole} />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const TILE = 112;
const GAP = 6;

const styles = StyleSheet.create({
  grid: { alignSelf: 'flex-end', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: GAP, maxWidth: 2 * TILE + GAP },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: hestia.radius.card,
    backgroundColor: hestia.colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { width: 2 * TILE + GAP, height: 2 * TILE + GAP },
  retry: { padding: 8, fontSize: 13, textAlign: 'center', color: hestia.colors.emberInk },
  full: { flex: 1, backgroundColor: hestia.colors.ink },
  close: { width: 44, height: 44, margin: 8, alignItems: 'center', justifyContent: 'center' },
  whole: { flex: 1, width: '100%' },
});
