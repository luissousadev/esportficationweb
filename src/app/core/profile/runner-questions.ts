/** Onboarding questions. The answers describe where the runner is and what they want first. */
export const COMFORT_DISTANCES = [
  { value: 'up-to-5', label: 'Até 5 km' },
  { value: '5-to-10', label: 'De 5 a 10 km' },
  { value: '10-to-21', label: 'De 10 a 21 km' },
  { value: 'over-21', label: 'Mais de 21 km' },
] as const;

/** Describes the present. It never changes the weekly goal. */
export const WEEKLY_FREQUENCIES = [
  { value: 1, label: '1 vez' },
  { value: 2, label: '2 vezes' },
  { value: 3, label: '3 vezes' },
  { value: 4, label: '4 vezes ou mais' },
] as const;

export const OBJECTIVES = [
  { value: 'distance', label: 'Correr mais longe' },
  { value: 'pace', label: 'Melhorar meu ritmo' },
  { value: 'consistency', label: 'Manter a constância' },
  { value: 'race', label: 'Completar uma prova' },
] as const;

export interface RunnerAnswers {
  comfortDistance: (typeof COMFORT_DISTANCES)[number]['value'];
  weeklyFrequency: (typeof WEEKLY_FREQUENCIES)[number]['value'];
  objective: (typeof OBJECTIVES)[number]['value'];
}

export interface Question {
  key: keyof RunnerAnswers;
  text: string;
  options: readonly { value: string | number; label: string }[];
}

export const QUESTIONS: readonly Question[] = [
  {
    key: 'comfortDistance',
    text: 'Qual distância você corre hoje com conforto?',
    options: COMFORT_DISTANCES,
  },
  {
    key: 'weeklyFrequency',
    text: 'Quantas vezes você corre por semana?',
    options: WEEKLY_FREQUENCIES,
  },
  {
    key: 'objective',
    text: 'Qual é o primeiro objetivo que você quer conquistar com o Sportfication?',
    options: OBJECTIVES,
  },
];

export function answerLabel(key: keyof RunnerAnswers, answers: Partial<RunnerAnswers>): string {
  const question = QUESTIONS.find((item) => item.key === key);
  return question?.options.find((option) => option.value === answers[key])?.label ?? '';
}

export function isAnswered(question: Question, answers: Partial<RunnerAnswers>): boolean {
  return question.options.some((option) => option.value === answers[question.key]);
}
