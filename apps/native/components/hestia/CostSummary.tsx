import { StyleSheet, View } from 'react-native';
import { pounds } from '../cars/carStatus';
import { hestia } from '../../theme/hestia';
import { HText } from './Text';

export interface Cost {
  title: string;
  pounds: number;
}

/** What it all costs, at the top of Bills and Insurance: the total in large words, then a bar of its parts. */
export function CostSummary({ total, detail, costs }: { total: string; detail: string; costs: Cost[] }) {
  return (
    <View style={styles.summary}>
      <View style={styles.head}>
        <HText style={styles.total}>{total}</HText>
        <HText style={styles.detail}>{detail}</HText>
      </View>
      <CostBar costs={costs} />
    </View>
  );
}

const TONES = [hestia.colors.stone, hestia.colors.stoneLight, hestia.colors.field, hestia.colors.chip, hestia.colors.rule];

/** A quiet bar of what each part costs, with its key. */
export function CostBar({ costs }: { costs: Cost[] }) {
  return (
    <View style={styles.cost}>
      <View style={styles.bar}>
        {costs.map((cost, index) => (
          <View key={cost.title} style={{ flex: cost.pounds, backgroundColor: TONES[index] }} />
        ))}
      </View>
      <View style={styles.keys}>
        {costs.map((cost, index) => (
          <View key={cost.title} style={styles.key}>
            <View style={[styles.swatch, { backgroundColor: TONES[index] }]} />
            <HText style={styles.label}>{`${cost.title} ${pounds(cost.pounds)}`}</HText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 8, paddingHorizontal: 2 },
  head: { gap: 2 },
  total: { fontFamily: hestia.fonts.semiBold, fontSize: 22 },
  detail: { fontSize: 13, color: hestia.colors.muted },
  cost: { gap: 8 },
  bar: { flexDirection: 'row', height: 8, gap: 2, borderRadius: 4, overflow: 'hidden' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 8, height: 8, borderRadius: 2 },
  label: { fontSize: 12, color: hestia.colors.muted },
});
