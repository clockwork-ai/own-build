export const BUDGET_QUESTION: {
  readonly question: string;
  readonly helper: string;
  readonly options: readonly string[];
};

export const BUDGET_QUESTION_MARKER: string;

export function budgetQuestionMarkup(): string;

export function applyBudgetQuestion(html: string): string;
