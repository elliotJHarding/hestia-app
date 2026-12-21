import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { AreaBlock } from '@meals_client/core';
import { FieldRow, ItemCard } from './AreaCard';
import { dueDate } from './dates';
import { CheckIcon } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/** What a member can change in an agent-made area. The agent changes the rest. */
export interface BlockEdits {
  saveNotes(blockId: string, text: string): Promise<unknown>;
  setDone(blockId: string, itemId: string, done: boolean): void;
}

type Of<T extends AreaBlock['type']> = Extract<AreaBlock, { type: T }>;

/**
 * One block of an agent-made area's dashboard. Its title is not a heading: it joins the notes, or stands under a
 * row that has no detail of its own. A block type the app does not know is left out.
 */
export function Block({ block, edits }: { block: AreaBlock; edits: BlockEdits }) {
  switch (block.type) {
    case 'figures': return <Figures block={block} />;
    case 'notes': return <Notes block={block} edits={edits} />;
    case 'list': return <List block={block} />;
    case 'checklist': return <Checklist block={block} edits={edits} />;
    case 'cards': return <Cards block={block} />;
    default: return null;
  }
}

function Figures({ block }: { block: Of<'figures'> }) {
  return (
    <View style={styles.figures}>
      {block.items.map((item, index) => (
        <View key={`${item.label}-${index}`} style={[styles.card, styles.figure]}>
          <HText style={styles.figureValue}>{item.value}</HText>
          <HText style={styles.muted}>{item.label}</HText>
        </View>
      ))}
    </View>
  );
}

function Notes({ block, edits }: { block: Of<'notes'>; edits: BlockEdits }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const editing = draft !== null;

  const save = async () => {
    if (draft === null) return;
    try {
      await edits.saveNotes(block.id, draft);
      setDraft(null);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  if (!editing) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Edit these notes"
        onPress={() => setDraft(block.text)}
        style={({ pressed }) => [styles.card, styles.padded, pressed && styles.pressed]}
      >
        {block.title ? <HText style={styles.notesTitle}>{block.title}</HText> : null}
        <HText style={styles.notes}>{block.text || 'No notes yet. Tap to write some.'}</HText>
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, styles.padded, styles.notesEdit]}>
      <TextInput
        accessibilityLabel={block.title ?? 'Notes'}
        value={draft}
        onChangeText={setDraft}
        multiline
        autoFocus
        maxLength={2000}
        style={styles.notesInput}
      />
      {failed ? <HText style={styles.error}>The notes were not saved. Try again.</HText> : null}
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" onPress={save} style={styles.save}>
          <HText style={styles.saveLabel}>Save</HText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setDraft(null)} style={styles.cancel}>
          <HText style={styles.cancelLabel}>Cancel</HText>
        </Pressable>
      </View>
    </View>
  );
}

function List({ block }: { block: Of<'list'> }) {
  return (
    <View style={styles.card}>
      {block.items.map((item, index) => (
        <View key={`${item.text}-${index}`} style={[styles.row, index > 0 && styles.rule]}>
          <View style={styles.rowText}>
            <HText>{item.text}</HText>
            {item.detail || block.title ? <HText style={styles.muted}>{item.detail || block.title}</HText> : null}
          </View>
          {item.date ? <DateText iso={item.date} /> : null}
        </View>
      ))}
    </View>
  );
}

function Checklist({ block, edits }: { block: Of<'checklist'>; edits: BlockEdits }) {
  const done = block.items.filter((item) => item.done).length;
  return (
    <View style={styles.card}>
      {block.items.map((item, index) => (
        <Pressable
          key={item.id}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.done }}
          onPress={() => edits.setDone(block.id, item.id, !item.done)}
          style={({ pressed }) => [styles.row, index > 0 && styles.rule, pressed && styles.pressed]}
        >
          <View style={[styles.box, item.done && styles.boxDone]}>{item.done ? <CheckIcon size={14} /> : null}</View>
          <HText style={[styles.rowText, item.done && styles.done]}>{item.text}</HText>
          {item.due && !item.done ? <DateText iso={item.due} /> : null}
        </Pressable>
      ))}
      <HText style={[styles.progress, styles.rule]}>
        {[block.title, `${done} of ${block.items.length} done`].filter(Boolean).join(' · ')}
      </HText>
    </View>
  );
}

function Cards({ block }: { block: Of<'cards'> }) {
  return (
    <>
      {block.cards.map((card, index) => (
        <ItemCard key={`${card.title}-${index}`} title={card.title} subtitle={card.subtitle || block.title}>
          {card.fields.map((field, fieldIndex) => {
            const due = field.date ? dueDate(field.date) : null;
            const value = [field.value, due?.text].filter(Boolean).join(' · ');
            return <FieldRow key={`${field.label}-${fieldIndex}`} label={field.label} value={value} tone={due?.tone} />;
          })}
        </ItemCard>
      ))}
    </>
  );
}

function DateText({ iso }: { iso: string }) {
  const due = dueDate(iso);
  return <HText style={due.tone === 'later' ? styles.dateLater : styles.dateSoon}>{due.text}</HText>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  padded: { paddingVertical: 12, paddingHorizontal: 14 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: hestia.spacing.sm },
  figure: { flexGrow: 1, flexBasis: '30%', paddingVertical: 10, paddingHorizontal: 12 },
  figureValue: { fontFamily: hestia.fonts.bold, fontSize: 20 },
  notesTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 15, marginBottom: 2 },
  notes: { fontSize: 14, lineHeight: 21 },
  progress: { paddingVertical: 9, paddingHorizontal: 14, fontSize: 13, color: hestia.colors.muted },
  notesEdit: { gap: hestia.spacing.sm },
  notesInput: {
    minHeight: 96,
    textAlignVertical: 'top',
    fontFamily: hestia.fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: hestia.colors.ink,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    padding: hestia.spacing.sm,
  },
  buttons: { flexDirection: 'row', gap: hestia.spacing.sm },
  save: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  saveLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  cancel: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    borderWidth: 1,
    borderColor: hestia.colors.field,
  },
  cancelLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.inkSoft },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  rule: { borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  rowText: { flex: 1 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: hestia.colors.dashed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: { backgroundColor: hestia.colors.ok, borderColor: hestia.colors.ok },
  done: { color: hestia.colors.muted, textDecorationLine: 'line-through' },
  dateSoon: { fontFamily: hestia.fonts.bold, fontSize: 13, color: hestia.colors.emberDeep },
  dateLater: { fontSize: 13, color: hestia.colors.inkSoft },
  muted: { fontSize: 13, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.emberInk },
  pressed: { opacity: 0.7 },
});
