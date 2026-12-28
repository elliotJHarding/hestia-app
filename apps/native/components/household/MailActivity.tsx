import { useState } from 'react';
import type { MailAccess, MailTriage } from '@meals_client/core';
import { Card, LinkRow, Row } from '../hestia/Row';

const RECENT = 10;
const COLLAPSED = 3;

interface Activity {
  /** An ISO instant. */
  at: string;
  title: string;
  detail?: string;
}

/** What Hestia did in the inbox: the new mail it went through by itself, and behind a link, each search and read. */
export function MailActivity({ triages, accessLog }: { triages: MailTriage[]; accessLog: MailAccess[] }) {
  const [showsAccess, setShowsAccess] = useState(false);
  return (
    <>
      <ActivityCard label="New email that Hestia checked" entries={triages.map(describeTriage)} />
      {accessLog.length === 0 ? null : showsAccess ? (
        <ActivityCard label="Searches and reads" entries={accessLog.map(describeAccess)} />
      ) : (
        <Card label="Searches and reads">
          <LinkRow label="See every search and read" onPress={() => setShowsAccess(true)} />
        </Card>
      )}
    </>
  );
}

/** The newest entries. "Show more" opens the rest of the recent ones. */
function ActivityCard({ label, entries }: { label: string; entries: Activity[] }) {
  const [all, setAll] = useState(false);
  if (entries.length === 0) return null;
  return (
    <Card label={label}>
      {entries.slice(0, all ? RECENT : COLLAPSED).map(({ at, title, detail }, index) => (
        <Row key={`${at}-${index}`} title={title} detail={detail} state={formatWhen(at)} />
      ))}
      {entries.length > COLLAPSED ? <LinkRow label={all ? 'Show less' : 'Show more'} onPress={() => setAll(!all)} /> : null}
    </Card>
  );
}

const TRIAGE_OUTCOME: Record<MailTriage['status'], string> = {
  DONE: 'Nothing to do',
  FAILED: 'Hestia couldn’t read this',
  RETRY: 'Will try again soon',
  RUNNING: 'Checking now',
};

function describeTriage({ at, mailCount, status, summary }: MailTriage): Activity {
  const emails = mailCount === 1 ? '1 new email' : `${mailCount} new emails`;
  return { at, title: emails, detail: (status === 'DONE' && summary) || TRIAGE_OUTCOME[status] };
}

function describeAccess({ at, kind, detail, resultCount }: MailAccess): Activity {
  if (kind === 'READ') return { at, title: `Read “${detail ?? 'an email'}”` };
  return { at, title: `Searched for “${detail ?? ''}”`, detail: resultCount === 1 ? '1 email found' : `${resultCount} emails found` };
}

/** The time for today, else the day. */
function formatWhen(at: string): string {
  const when = new Date(at);
  return when.toDateString() === new Date().toDateString()
    ? when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
