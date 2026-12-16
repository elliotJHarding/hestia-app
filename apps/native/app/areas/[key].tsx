import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useCustomArea, useDeleteCustomArea, useEditCustomArea } from '@meals_client/core';
import { DeleteButton, EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen } from '../../components/hestia/AreaScreen';
import { Block, type BlockEdits } from '../../components/hestia/Blocks';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/**
 * An area that Hestia made. Hestia designs its dashboard from blocks; a member can edit
 * the notes, tick checklist items, and delete the whole area.
 */
export default function CustomAreaScreen() {
  const router = useRouter();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { data: area, isLoading, isError, isRefetching, refetch } = useCustomArea(key);
  const { setNotes, setItemDone } = useEditCustomArea(key);
  const remove = useDeleteCustomArea();
  const [problem, setProblem] = useState<string | null>(null);

  const edits: BlockEdits = {
    saveNotes: (blockId, text) => setNotes.mutateAsync({ blockId, text }),
    setDone: (blockId, itemId, done) =>
      setItemDone.mutate(
        { blockId, itemId, done },
        { onError: () => setProblem('The tick was not saved. Try again.') },
      ),
  };

  const onDelete = async () => {
    try {
      await remove.mutateAsync(key);
      router.replace('/');
    } catch {
      setProblem('The area was not deleted. Try again.');
    }
  };

  return (
    <AreaScreen
      areaKey={key}
      title={area?.name ?? ''}
      loading={isLoading}
      error={isError ? { message: 'Could not load this area.', retry: () => void refetch() } : undefined}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      lastChange={area?.lastChange}
      sourceNote="Hestia made this area and keeps it up to date. Ask in its chat to change it."
    >
      {area ? <HText style={styles.purpose}>{area.purpose}</HText> : null}
      {problem ? <HText accessibilityLiveRegion="polite" style={styles.problem}>{problem}</HText> : null}
      {area?.blocks.length === 0 ? (
        <EmptyArea areaKey={key} text="This area is empty. Tell Hestia what to keep here." />
      ) : null}
      {area?.blocks.map((block) => <Block key={block.id} block={block} edits={edits} />)}
      {area ? <DeleteButton label="Delete this area" onConfirm={onDelete} busy={remove.isPending} /> : null}
    </AreaScreen>
  );
}

const styles = StyleSheet.create({
  purpose: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  problem: { fontSize: 14, color: hestia.colors.emberInk },
});
