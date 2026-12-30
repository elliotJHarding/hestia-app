import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

const ShowOver = createContext<(content: ReactNode) => void>(() => {});

/** Lets a part deep in a screen draw over the whole app, and keep what it draws while it is out of view. */
export function OverlayHost({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ReactNode>(null);
  return (
    <ShowOver.Provider value={setContent}>
      <View style={styles.screen}>
        {children}
        {content}
      </View>
    </ShowOver.Provider>
  );
}

export function Overlay({ children }: { children: ReactNode }) {
  const show = useContext(ShowOver);
  useEffect(() => show(children));
  useEffect(() => () => show(null), []);
  return null;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
