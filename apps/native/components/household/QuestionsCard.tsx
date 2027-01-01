import { useRouter } from 'expo-router';
import { useQuestions } from '@meals_client/core';
import { QuestionIcon } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';

/** The way to everything that Hestia asked, once it has asked something. */
export function QuestionsCard() {
  const router = useRouter();
  const { data: questions = [] } = useQuestions();
  if (questions.length === 0) return null;

  const waiting = questions.filter(({ status }) => status === 'WAITING').length;
  return (
    <Card label="Questions">
      <Row
        mark={<Mark icon={<QuestionIcon />} />}
        title="Questions"
        state={waiting > 0 ? `${waiting} to answer` : null}
        tone="soon"
        onPress={() => router.push('/questions')}
      />
    </Card>
  );
}
