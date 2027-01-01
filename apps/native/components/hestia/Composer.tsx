import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useCameraPermissions } from 'expo-camera';
import { Image, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { OutgoingMessage, OutgoingPicture } from '@meals_client/core';
import { choosePictures, MAX_PICTURES, PictureProblem } from '../../platform/pictures';
import { canListen } from '../../platform/speech';
import { useGuardUnsentText } from '../../platform/unsentText';
import { useDictation } from '../../platform/useDictation';
import { usePastedPictures } from '../../platform/usePastedPictures';
import { contentColumn, hestia } from '../../theme/hestia';
import { CloseIcon, MicIcon, PhotoIcon, SendIcon } from './icons';
import { PhotoCamera } from './PhotoCamera';
import { HText } from './Text';

export const EMPTY_MESSAGE: OutgoingMessage = { text: '', pictures: [] };

export const isEmptyMessage = ({ text, pictures }: OutgoingMessage) => !text.trim() && !pictures.length;

/** The bar at the foot of a chat, or of a todo: a message to Hestia, typed or spoken, with pictures, and Send. */
export function Composer({ placeholder, message, onChange, onSend, busy, listensNow = false }: {
  placeholder: string;
  message: OutgoingMessage;
  onChange: Dispatch<SetStateAction<OutgoingMessage>>;
  onSend: () => void;
  busy: boolean;
  /** The member pressed a microphone to get here, so listen without one more press. */
  listensNow?: boolean;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [, askForCamera] = useCameraPermissions();
  const canSend = !isEmptyMessage(message) && !busy;
  const room = MAX_PICTURES - message.pictures.length;

  const add = async (pick: () => OutgoingPicture[] | Promise<OutgoingPicture[]>) => {
    setProblem(null);
    setChoosing(false);
    try {
      const picked = await pick();
      if (picked.length > room) setProblem(`You can send up to ${MAX_PICTURES} pictures at a time.`);
      onChange((current) => ({ ...current, pictures: [...current.pictures, ...picked].slice(0, MAX_PICTURES) }));
    } catch (error) {
      if (!(error instanceof PictureProblem)) console.warn('Could not add a picture', error);
      setProblem(error instanceof PictureProblem ? error.message : 'That picture didn’t open. Please try another.');
    }
  };
  const remove = (picture: OutgoingPicture) => {
    setProblem(null);
    onChange((current) => ({ ...current, pictures: current.pictures.filter((other) => other !== picture) }));
  };
  usePastedPictures(add);

  const dictation = useDictation({
    onText: (text) => onChange((current) => ({ ...current, text })),
    onProblem: setProblem,
  });
  const dictate = () => {
    setProblem(null);
    setChoosing(false);
    dictation.start(message.text);
  };
  useEffect(() => {
    if (listensNow) dictate();
    // Each time the member comes from a microphone, also to a chat that is open already.
  }, [listensNow]);

  const input = useRef<TextInput>(null);
  useEffect(() => {
    // A browser does not follow words that the member did not type.
    if (Platform.OS !== 'web' || !dictation.listening) return;
    const box = input.current as unknown as HTMLTextAreaElement;
    box.scrollTop = box.scrollHeight;
  }, [message.text, dictation.listening]);

  const type = (text: string) => {
    // The member corrects the words by hand: late words must not undo that.
    dictation.cancel();
    onChange((current) => ({ ...current, text }));
  };
  const send = () => {
    if (!canSend) return;
    dictation.cancel();
    onSend();
  };
  useGuardUnsentText(!isEmptyMessage(message));

  const openCamera = async () => {
    setChoosing(false);
    if ((await askForCamera()).granted) setCameraOpen(true);
    else setProblem('To take a photo, allow the camera for Hestia in your phone’s settings.');
  };
  // A browser's own picker offers the camera too.
  const pressPhoto = () => (Platform.OS === 'web' ? add(choosePictures) : setChoosing(!choosing));

  return (
    <View style={styles.bar}>
      <View style={styles.column}>
        {problem ? <HText accessibilityLiveRegion="polite" style={styles.problem}>{problem}</HText> : null}
        {message.pictures.length ? (
          <View style={styles.pictures}>
            {message.pictures.map((picture) => <Attached key={picture.uri} picture={picture} onRemove={() => remove(picture)} />)}
          </View>
        ) : null}
        {choosing ? <PictureSources onCamera={openCamera} onPhotos={() => add(choosePictures)} /> : null}
        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a picture"
            accessibilityState={{ disabled: room === 0, expanded: choosing }}
            disabled={room === 0}
            onPress={pressPhoto}
            style={[styles.round, room === 0 && styles.disabled]}
          >
            <PhotoIcon />
          </Pressable>
          <TextInput
            ref={input}
            accessibilityLabel={placeholder}
            placeholder={dictation.listening ? 'Listening' : placeholder}
            placeholderTextColor={hestia.colors.muted}
            value={message.text}
            onChangeText={type}
            onSubmitEditing={send}
            onKeyPress={(event) => {
              // On the web a multiline box takes Enter as a new line: send instead, unless Shift is down.
              const key = event.nativeEvent as { key: string; shiftKey?: boolean };
              if (Platform.OS === 'web' && key.key === 'Enter' && !key.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            submitBehavior="submit"
            returnKeyType="send"
            multiline
            style={[styles.input, growsOnWeb]}
          />
          {canListen ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dictation.listening ? 'Stop listening' : 'Dictate'}
              onPress={dictation.listening ? dictation.finish : dictate}
              style={[styles.round, dictation.listening && styles.listening]}
            >
              <MicIcon color={dictation.listening ? hestia.colors.ember : undefined} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !canSend }}
            disabled={!canSend}
            onPress={send}
            style={[styles.round, styles.send, !canSend && styles.disabled]}
          >
            <SendIcon />
          </Pressable>
        </View>
      </View>
      {cameraOpen ? (
        <PhotoCamera
          onClose={() => setCameraOpen(false)}
          onPhoto={(photo) => {
            setCameraOpen(false);
            add(() => [photo]);
          }}
        />
      ) : null}
    </View>
  );
}

/** On a phone, a picture comes from the camera or from the phone's photos. */
function PictureSources({ onCamera, onPhotos }: { onCamera: () => void; onPhotos: () => void }) {
  return (
    <View style={styles.sources}>
      <Source label="Take a photo" onPress={onCamera} />
      <Source label="Choose photos" onPress={onPhotos} />
    </View>
  );
}

function Source({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.source}>
      <HText style={styles.sourceLabel}>{label}</HText>
    </Pressable>
  );
}

function Attached({ picture, onRemove }: { picture: OutgoingPicture; onRemove: () => void }) {
  return (
    <View>
      <Image accessibilityIgnoresInvertColors source={{ uri: picture.uri }} resizeMode="cover" style={styles.thumbnail} />
      <Pressable accessibilityRole="button" accessibilityLabel="Remove this picture" hitSlop={10} onPress={onRemove} style={styles.remove}>
        <CloseIcon size={14} />
      </Pressable>
    </View>
  );
}

/** A phone grows the box with its text by itself. A browser does it only when asked, and React Native has no name for that. */
const growsOnWeb = Platform.OS === 'web' ? ({ fieldSizing: 'content' } as object) : null;

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, borderTopColor: hestia.colors.rule, backgroundColor: hestia.colors.surface },
  column: { ...contentColumn, gap: 10, paddingVertical: 10, paddingHorizontal: 12 },
  problem: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  pictures: { flexDirection: 'row', gap: 12 },
  thumbnail: { width: 64, height: 64, borderRadius: hestia.radius.field, backgroundColor: hestia.colors.chip },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: hestia.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  source: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.surface,
  },
  sourceLabel: { fontSize: 14 },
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
  round: { width: 44, height: 44, borderRadius: hestia.radius.pill, alignItems: 'center', justifyContent: 'center' },
  listening: { backgroundColor: hestia.colors.emberWash },
  send: { backgroundColor: hestia.colors.ember },
  disabled: { opacity: 0.4 },
});
