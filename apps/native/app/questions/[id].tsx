import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useQuestions, type Question } from '@meals_client/core';
import { AnswerForm } from '../../components/questions/AnswerForm';
import { answeredBy, replyTo } from '../../components/questions/questions';
import { QuestionsShell } from '../../components/questions/QuestionsShell';
import { Card } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/** Why Hestia asks: the finding and its facts. A member can answer here, or change the answer. */
export default function QuestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: questions, isLoading } = useQuestions();
  const question = questions?.find((candidate) => candidate.id === id);

  if (!question) {
    return (
      <QuestionsShell title="Question" home="/">
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : <HText>Hestia cannot find this question.</HText>}
      </QuestionsShell>
    );
  }
  return (
    <QuestionsShell title={question.finding ?? question.text} home="/">
      {question.facts.length > 0 ? (
        <Card label="Facts">
          {question.facts.map((fact, index) => (
            <HText key={index} style={styles.fact}>{fact}</HText>
          ))}
        </Card>
      ) : null}
      <View style={styles.answer}>
        {question.finding ? <HText style={styles.text}>{question.text}</HText> : null}
        <HText style={styles.outcome}>{outcomeOf(question)}</HText>
      </View>
      <AnswerForm key={question.answer} question={question} />
    </QuestionsShell>
  );
}

function outcomeOf(question: Question): string {
  if (question.status === 'ANSWERED') return `${answeredBy(question)}. ${replyTo(question)}`;
  const [first] = question.answers;
  return first?.then ? `If you say “${first.answer}”: ${first.then}` : question.guess;
}

const styles = StyleSheet.create({
  fact: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    fontSize: 15,
    lineHeight: 20,
  },
  answer: { gap: 4 },
  text: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  outcome: { fontSize: 14, lineHeight: 21, color: hestia.colors.inkSoft },
});
