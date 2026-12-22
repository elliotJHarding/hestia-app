import { useRouter } from 'expo-router';
import { useQuestions, type Question } from '@meals_client/core';
import { answeredBy } from '../../components/questions/questions';
import { QuestionsShell } from '../../components/questions/QuestionsShell';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';

/** Everything that Hestia asked, newest first. A member can change each answer, also one from another member. */
export default function QuestionsScreen() {
  const router = useRouter();
  const { data: questions = [], isError } = useQuestions();
  return (
    <QuestionsShell title="What Hestia asked" home="/household">
      {isError ? <HText>Could not load the questions.</HText> : null}
      {questions.length > 0 ? (
        <Card label="Questions">
          {[...questions].reverse().map((question) => (
            <Row
              key={question.id}
              title={question.text}
              detail={stateOf(question)}
              onPress={() => router.push({ pathname: '/questions/[id]', params: { id: question.id } })}
            />
          ))}
        </Card>
      ) : null}
    </QuestionsShell>
  );
}

function stateOf(question: Question): string {
  switch (question.status) {
    case 'ANSWERED': return answeredBy(question);
    case 'ENDED': return `${question.decidedBy} does not want this question`;
    case 'WAITING': return `No answer yet. ${question.guess}`;
  }
}
