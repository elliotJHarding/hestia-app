import { ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useComingUp } from '@meals_client/core';
import { EventRows } from '../../components/calendar/EventRow';
import { NotIncluded } from '../../components/calendar/NotIncluded';
import { HelpTopBar, helpStyles } from '../../components/hestia/Help';
import { Card } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/** Every event of the next two weeks, with the routine ones and those that the member hid. */
export default function AllEventsScreen() {
  const { data, isLoading, isError } = useComingUp();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={helpStyles.screen}>
      <ScrollView contentContainerStyle={helpStyles.content}>
        <HelpTopBar backLabel="Coming up" fallback="/calendar" saved={false} />
        <HText accessibilityRole="header" style={helpStyles.title}>All events</HText>
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {isError ? <HText>Could not load your calendars.</HText> : null}
        {data && data.events.length > 0 ? (
          <Card label="Every event of the next two weeks">
            <EventRows events={data.events} />
          </Card>
        ) : null}
        {data?.events.length === 0 ? <HText>No events in the next two weeks.</HText> : null}
        <NotIncluded members={data?.membersNotIncluded ?? []} />
      </ScrollView>
    </SafeAreaView>
  );
}
