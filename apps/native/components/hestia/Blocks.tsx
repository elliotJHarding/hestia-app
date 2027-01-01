import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useAreaPicture, useTodos, type AreaBlock, type AreaRow, type AreaStage } from '@meals_client/core';
import { FieldRow, ItemCard } from './AreaCard';
import { NeedsYou } from '../todos/TodoRow';
import { isOpen } from '../todos/todos';
import { dateRange, daysUntil, dueDate, weekdayRange } from './dates';
import { AreaIcon, CheckIcon } from './icons';
import { Card, Mark, Row } from './Row';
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
    case 'lead': return <Lead block={block} />;
    case 'stages': return <Stages block={block} />;
    case 'rows': return <Rows block={block} />;
    case 'todos': return <AreaTodos block={block} />;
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

/** The one thing to see first, large: a photo if there is one, the title, its day, and a line that helps. */
function Lead({ block }: { block: Of<'lead'> }) {
  const { data: picture } = useAreaPicture(block.pictureId);
  const day = block.startsOn ? [weekdayRange(block.startsOn, block.endsOn), block.time].filter(Boolean).join(', ') : null;
  return (
    <View style={[styles.card, styles.lead]}>
      {picture ? <Image accessibilityIgnoresInvertColors source={{ uri: picture }} resizeMode="cover" style={styles.leadPicture} /> : null}
      <View style={styles.leadText}>
        <HText style={styles.leadTitle}>{block.title}</HText>
        {day ? <HText style={styles.leadDay}>{day}</HText> : null}
        {block.text ? <HText style={styles.muted}>{block.text}</HText> : null}
      </View>
      {block.figures.length > 0 ? (
        <View style={[styles.leadFigures, styles.rule]}>
          {block.figures.map((figure, index) => (
            <View key={`${figure.label}-${index}`} style={[styles.leadFigure, index > 0 && styles.leadFigureRule]}>
              <HText style={styles.leadFigureValue}>{figure.value}</HText>
              <HText style={styles.muted}>{figure.label}</HText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Where a stage is today, from its dates: the first stage that is not done, and has not started, is next. */
function stageStates(stages: AreaStage[]): ('done' | 'now' | 'next' | 'later')[] {
  const hasStarted = (stage: AreaStage) => stage.startsOn !== null && daysUntil(stage.startsOn) <= 0;
  const next = stages.findIndex((stage) => !stage.done && !hasStarted(stage));
  return stages.map((stage, index) => (stage.done ? 'done' : hasStarted(stage) ? 'now' : index === next ? 'next' : 'later'));
}

function Stages({ block }: { block: Of<'stages'> }) {
  const states = stageStates(block.items);
  return (
    <Card label={block.title ?? 'Stages'}>
      {block.items.map((stage, index) => {
        const state = states[index];
        const current = state === 'now' || state === 'next';
        return (
          <Row
            key={`${stage.text}-${index}`}
            mark={
              <View style={[styles.stageMark, state === 'done' && styles.stageDone, current && styles.stageCurrent]}>
                {state === 'done' ? <CheckIcon size={13} color={hestia.colors.ok} /> : <View style={[styles.stageDot, current && styles.stageDotCurrent]} />}
              </View>
            }
            title={stage.text}
            detail={stage.startsOn ? dateRange(stage.startsOn, stage.endsOn) : null}
            state={state === 'now' ? 'Now' : state === 'next' ? 'Next' : null}
            tone={current ? 'soon' : 'ok'}
          />
        );
      })}
    </Card>
  );
}

function Rows({ block }: { block: Of<'rows'> }) {
  return (
    <Card label={block.title ?? 'Details'}>
      {block.items.map((item, index) => <ThingRow key={`${item.text}-${index}`} item={item} />)}
    </Card>
  );
}

/** One thing, person or service. It opens its todo, and it can be called. A near day has colour. */
function ThingRow({ item }: { item: AreaRow }) {
  const router = useRouter();
  const { data: picture } = useAreaPicture(item.pictureId);
  const due = item.startsOn && !item.endsOn ? dueDate(item.startsOn) : null;
  const days = item.startsOn && item.endsOn ? dateRange(item.startsOn, item.endsOn) : null;
  return (
    <Row
      mark={picture
        ? <Image accessibilityIgnoresInvertColors source={{ uri: picture }} resizeMode="cover" style={styles.thingPicture} />
        : <Mark logo={item.provider} icon={<AreaIcon name={item.icon ?? 'box'} size={20} color={hestia.colors.stone} />} />}
      title={item.text}
      detail={[item.detail, days].filter(Boolean).join(' · ')}
      value={item.value}
      state={due?.text}
      tone={due?.tone === 'overdue' ? 'problem' : due?.tone === 'soon' ? 'soon' : 'ok'}
      onPress={item.todoId ? () => router.push({ pathname: '/todos/[id]', params: { id: item.todoId! } }) : undefined}
      accessibilityHint={item.todoId ? 'Opens the todo' : undefined}
      action={item.phone ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Call ${item.text}`}
          onPress={() => void Linking.openURL(`tel:${item.phone!.replace(/[^+\d]/g, '')}`)}
          style={({ pressed }) => [styles.call, pressed && styles.pressed]}
        >
          <HText style={styles.callLabel}>Call</HText>
        </Pressable>
      ) : null}
    />
  );
}

/** The household's own todos about this area. A tick here counts everywhere. */
function AreaTodos({ block }: { block: Of<'todos'> }) {
  const { data: todos = [] } = useTodos();
  return <NeedsYou todos={todos.filter((todo) => isOpen(todo) && block.todoIds.includes(todo.id))} />;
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
  lead: { overflow: 'hidden' },
  leadPicture: { width: '100%', height: 190 },
  leadText: { gap: 3, padding: 14 },
  leadTitle: { fontFamily: hestia.fonts.bold, fontSize: 20, lineHeight: 26 },
  leadDay: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  leadFigures: { flexDirection: 'row' },
  leadFigure: { flex: 1, minWidth: 0, paddingVertical: 11, paddingHorizontal: 14 },
  leadFigureRule: { borderLeftWidth: 1, borderLeftColor: hestia.colors.ruleSoft },
  leadFigureValue: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  stageMark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: hestia.colors.ruleSoft },
  stageDone: { backgroundColor: hestia.colors.paper },
  stageCurrent: { backgroundColor: hestia.colors.emberWash },
  stageDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: hestia.colors.stoneLight },
  stageDotCurrent: { backgroundColor: hestia.colors.ember },
  thingPicture: { width: 40, height: 40, borderRadius: 10 },
  call: {
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
  },
  callLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  dateSoon: { fontFamily: hestia.fonts.bold, fontSize: 13, color: hestia.colors.emberDeep },
  dateLater: { fontSize: 13, color: hestia.colors.inkSoft },
  muted: { fontSize: 13, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.emberInk },
  pressed: { opacity: 0.7 },
});
