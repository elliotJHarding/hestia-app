import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnswerWebJob, type JobQuestion, type WebJob } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';
import { answerWords, firstAnswer, isUnreadable, type JobAnswer } from './jobAnswers';
import { JobQuestionInput } from './JobQuestionInput';

/** What a website asks while Hestia works. The member taps, or answers in their own words in the chat. */
export function PageQuestions({ job, questions }: { job: WebJob; questions: JobQuestion[] }) {
  const send = useAnswerWebJob();
  const [answers, setAnswers] = useState<JobAnswer[]>(() => questions.map(firstAnswer));
  const [error, setError] = useState<string | null>(null);

  const sendAnswers = () => {
    const unread = questions.find((question, index) => isUnreadable(question, answers[index]));
    if (unread) return setError(`Hestia can’t read your answer to “${unread.text}”`);
    send.mutate(
      { id: job.id, answers: questions.map((question, index) => ({ question: question.text, answer: answerWords(question, answers[index]) })) },
      { onError: () => setError('That didn’t send. Please try again.') });
  };

  return (
    <View style={styles.part}>
      {questions.map((question, index) => (
        <JobQuestionInput
          key={question.text} question={question} answer={answers[index]}
          onChange={(answer) => {
            setError(null);
            setAnswers((given) => given.map((old, at) => (at === index ? answer : old)));
          }}
        />
      ))}
      {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
      <Button label="Carry on" onPress={sendAnswers} loading={send.isPending} />
      <HText style={styles.quiet}>Or just tell me below.</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 14 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.problem },
});
