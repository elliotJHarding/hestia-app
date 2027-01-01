import { useCallback, useState, type ReactNode } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useEndQuestion, useQuestions, type Question } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { FlameMark } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { messageOf } from '../profile/messageOf';
import { AnswerForm, TextButton } from './AnswerForm';
import { answeredBy, replyTo } from './questions';

/**
 * The one question that Hestia asks now, on Home. After an answer the card says what Hestia will do, and it stays
 * until the member leaves Home. Then the next question can come. With no question to show, it shows otherwise.
 */
export function QuestionCard({ otherwise }: { otherwise?: ReactNode }) {
  const { data: questions = [], refetch } = useQuestions();
  const [shownId, setShownId] = useState<string>();
  const [later, setLater] = useState<string[]>([]);

  // Hestia asks while the app is open, and the tabs keep Home in memory.
  useFocusEffect(
    useCallback(() => {
      void refetch();
      return () => setShownId(undefined);
    }, [refetch]),
  );

  const next = questions.find(({ id, status }) => status === 'WAITING' && !later.includes(id));
  const question = questions.find(({ id, status }) => id === shownId && status !== 'ENDED') ?? next;
  if (!question) return <>{otherwise}</>;

  return (
    <View key={question.id} style={styles.card}>
      {question.status === 'ANSWERED' ? (
        <Answered question={question} />
      ) : (
        <Waiting
          question={question}
          onDecide={() => setShownId(question.id)}
          onLater={() => setLater((ids) => [...ids, question.id])}
        />
      )}
    </View>
  );
}

interface WaitingProps {
  question: Question;
  /** Keeps the question on the card. When another member answered first, the card then shows that answer. */
  onDecide: () => void;
  onLater: () => void;
}

function Waiting({ question, onDecide, onLater }: WaitingProps) {
  const router = useRouter();
  const end = useEndQuestion();
  const stopAsking = () => {
    onDecide();
    end.mutate(question);
  };
  return (
    <>
      <Heading text={question.text} />
      {question.evidence ? (
        <View style={styles.words}>
          <TextButton
            muted
            label={question.evidence}
            onPress={() => router.push({ pathname: '/questions/[id]', params: { id: question.id } })}
          />
        </View>
      ) : null}
      <View style={styles.words}>
        <AnswerForm
          question={question}
          onSend={onDecide}
          dismiss={
            question.kind === 'FOOD_RULES' ? (
              <TextButton muted label="Later" onPress={onLater} />
            ) : (
              <TextButton muted label="Don't ask this" onPress={stopAsking} />
            )
          }
        />
      </View>
      {end.isError ? <HText style={styles.error}>{messageOf(end.error, 'That did not work. Try again.')}</HText> : null}
    </>
  );
}

function Answered({ question }: { question: Question }) {
  const [changing, setChanging] = useState(false);
  if (changing) {
    return (
      <>
        <Heading text={question.text} />
        <View style={styles.words}>
          <AnswerForm
            question={question}
            onAnswered={() => setChanging(false)}
            dismiss={<TextButton muted label="Keep the answer" onPress={() => setChanging(false)} />}
          />
        </View>
      </>
    );
  }
  return (
    <>
      <Heading text={replyTo(question)} />
      <View style={styles.words}>
        <HText style={styles.answer}>{answeredBy(question)}</HText>
        <TextButton label="Change" onPress={() => setChanging(true)} />
      </View>
    </>
  );
}

function Heading({ text }: { text: string }) {
  return (
    <View style={styles.heading}>
      <View style={styles.flame}>
        <FlameMark size={16} />
      </View>
      <HText style={styles.title}>{text}</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 4,
    paddingTop: 14,
    paddingBottom: 4,
    paddingHorizontal: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  heading: { flexDirection: 'row', gap: 16 },
  flame: { width: 16, paddingTop: 3 },
  title: { flex: 1, fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  /** Under the question, after the flame. */
  words: { paddingLeft: 32 },
  answer: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  error: { paddingBottom: 8, fontSize: 13, color: hestia.colors.problem },
});
