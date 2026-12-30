import { useRef, useState } from 'react';
import { CameraView } from 'expo-camera';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { OutgoingPicture } from '@meals_client/core';
import { CloseIcon } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/** The phone's camera, full screen. One press takes the photo and gives it to the message. */
export function PhotoCamera({ onPhoto, onClose }: { onPhoto: (photo: OutgoingPicture) => void; onClose: () => void }) {
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const takePhoto = async () => {
    setReady(false);
    setFailed(false);
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.8 });
      if (!photo) throw new Error('The camera gave no photo');
      onPhoto({ uri: photo.uri, name: 'photo.jpg', mimeType: 'image/jpeg' });
    } catch (error) {
      console.warn('Could not take a photo', error);
      setFailed(true);
      setReady(true);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <View style={styles.screen}>
          <CameraView ref={camera} style={StyleSheet.absoluteFill} onCameraReady={() => setReady(true)} />
          <SafeAreaView style={styles.controls}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close the camera" hitSlop={8} onPress={onClose} style={styles.close}>
              <CloseIcon size={22} />
            </Pressable>
            <View style={styles.foot}>
              {failed ? <HText accessibilityLiveRegion="polite" style={styles.failed}>That didn’t work. Please try again.</HText> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Take the photo"
                accessibilityState={{ disabled: !ready }}
                disabled={!ready}
                onPress={takePhoto}
                style={[styles.shutter, !ready && styles.shutterBusy]}
              />
            </View>
          </SafeAreaView>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.ink },
  controls: { flex: 1, justifyContent: 'space-between', padding: hestia.gutter },
  close: {
    width: 44,
    height: 44,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foot: { alignItems: 'center', gap: 12, paddingBottom: 12 },
  failed: { padding: 8, color: hestia.colors.surface, backgroundColor: hestia.colors.ink },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 5,
    borderColor: hestia.colors.rule,
    backgroundColor: hestia.colors.surface,
  },
  shutterBusy: { opacity: 0.4 },
});
