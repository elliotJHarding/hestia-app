import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { type ReceiptDto, type ReceiptIngestionResultDto } from '@elliotJHarding/meals-api';
import {
  useReceipts,
  useIngestReceipt,
  ingestErrorMessage,
  type IngestReceiptRequestFormatEnum,
} from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { AppText, cardRowStyle, LoadingState, MEALS_AREA_EDGES, Screen } from '../../components/ui';
import { SectionLabel } from '../../components/hestia/Text';
import { UploadCard } from '../../components/shop/UploadCard';
import { IngestionResult } from '../../components/shop/IngestionResult';

/**
 * Shop: receipt ingestion and the list of past receipts.
 *
 * Server state comes entirely from core: `useReceipts` for the list and
 * `useIngestReceipt` for the upload. The list re-fetches itself after a
 * successful ingest (the mutation invalidates ['receipts']); a list fetch error
 * is benign (an empty list), matching the web view's `data: receipts = []`.
 *
 * The whole screen is one FlatList of past receipts. Its header holds the
 * upload card, any ingest error and the result summary, so it scrolls as a unit.
 */
export default function ShopScreen() {
  // A list-fetch failure is non-fatal: receipts stays [] (an empty list is
  // acceptable, matching web's `data: receipts = []`), so we don't read isError.
  const { data: receipts = [], isLoading } = useReceipts();
  const ingestReceipt = useIngestReceipt();

  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<ReceiptIngestionResultDto | null>(null);

  const working = ingestReceipt.isPending;

  const ingest = async (rawContent: string, format: IngestReceiptRequestFormatEnum) => {
    setErrorMessage('');
    setResult(null);
    try {
      const outcome = await ingestReceipt.mutateAsync({ rawContent, format });
      setResult(outcome);
    } catch (error: unknown) {
      console.error('Ingestion failed', error);
      setErrorMessage(ingestErrorMessage(error) ?? 'Something went wrong reading the receipt');
    }
  };

  const header = (
    <View style={styles.header}>
      <AppText variant="caption">Add the order email after each shop.</AppText>

      <View style={styles.uploadBlock}>
        <UploadCard working={working} onIngest={ingest} />
      </View>

      {errorMessage ? (
        <AppText color="emberInk" style={styles.error}>
          {errorMessage}
        </AppText>
      ) : null}

      {result ? (
        <View style={styles.resultBlock}>
          <IngestionResult result={result} />
        </View>
      ) : null}

      {receipts.length > 0 ? (
        <View style={styles.pastShops}>
          <SectionLabel>Past shops</SectionLabel>
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen edges={MEALS_AREA_EDGES} padded={false}>
      {isLoading ? (
        <LoadingState />
      ) : (
        <FlatList<ReceiptDto>
          data={receipts}
          keyExtractor={(receipt) => String(receipt.id)}
          ListHeaderComponent={header}
          renderItem={({ item, index }) => (
            <ReceiptRow receipt={item} isFirst={index === 0} isLast={index === receipts.length - 1} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

type ReceiptRowProps = { receipt: ReceiptDto; isFirst: boolean; isLast: boolean };

function ReceiptRow({ receipt, isFirst, isLast }: ReceiptRowProps) {
  return (
    <View style={[cardRowStyle({ isFirst, isLast }), styles.row]}>
      <AppText style={styles.rowDate}>
        {receipt.orderDate ? String(receipt.orderDate) : '—'}
      </AppText>
      <AppText variant="caption" style={styles.rowItems}>
        {receipt.groceryItems?.length ?? 0} items
      </AppText>
      <AppText variant="bodyStrong" style={styles.rowTotal}>
        {receipt.total != null ? `£${receipt.total.toFixed(2)}` : ''}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: hestia.gutter,
    paddingTop: hestia.spacing.lg,
    paddingBottom: hestia.spacing.xxl,
  },
  header: {
    marginBottom: hestia.spacing.sm,
  },
  uploadBlock: {
    marginTop: hestia.spacing.md,
  },
  error: {
    marginTop: hestia.spacing.md,
  },
  resultBlock: {
    marginTop: hestia.spacing.xl,
  },
  pastShops: {
    marginTop: hestia.spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hestia.spacing.md,
  },
  rowDate: {
    flex: 1,
  },
  rowItems: {
    marginHorizontal: hestia.spacing.md,
  },
  rowTotal: {
    minWidth: 64,
    textAlign: 'right',
  },
});
