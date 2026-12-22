import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';
import type { Question, QuestionsApi } from './questionsApi';

/** What Hestia asked, with the answers, oldest first. */
export function useQuestions() {
  const { questionsApi } = useMealsApi();
  return useQuery<Question[]>({
    queryKey: queryKeys.questions,
    queryFn: () => questionsApi.list(),
  });
}

/** Answers a question, or changes the answer that the member sees. */
export function useAnswerQuestion() {
  return useQuestionChange((api, { question, answer }: { question: Question; answer: string }) =>
    question.status === 'ANSWERED' ? api.changeAnswer(question.id, answer) : api.answer(question.id, answer));
}

/** "Don't ask this". */
export function useEndQuestion() {
  return useQuestionChange((api, question: Question) => api.end(question.id));
}

function useQuestionChange<Change>(send: (api: QuestionsApi, change: Change) => Promise<Question>) {
  const { questionsApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(questionsApi, change),
    onSuccess: (changed) =>
      queryClient.setQueryData<Question[]>(queryKeys.questions, (questions) =>
        questions?.map((question) => (question.id === changed.id ? changed : question))),
    // Another member can answer first. Then the member must see that answer.
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.questions }),
  });
}
