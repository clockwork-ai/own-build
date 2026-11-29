// The only authored copy for the register interest budget question.
// The page, the server check and the tests read this constant.

export const BUDGET_QUESTION = {
  question: "Foundation is £995 to set up, then £99 a month. Or there's no setup fee and it's £179 a month. Both have a 12-month minimum and no VAT added. Growth and Autopilot are priced on your call. If the work comes in, could you fit that in?",
  helper: "A straight answer helps me. Saying no won't count against you.",
  options: [
    "Yes, that works for me",
    "Maybe, once I can see it bringing in work",
    "No, not right now",
  ],
};

export const BUDGET_QUESTION_MARKER = "<!-- BUDGET_QUESTION -->";

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Fieldset markup for the budget question. Built only from BUDGET_QUESTION. */
export function budgetQuestionMarkup() {
  const radios = BUDGET_QUESTION.options.map((option, index) => {
    const required = index === 0 ? " required" : "";
    const text = escapeHtml(option);
    return `<label class="ri-opt"><input type="radio" name="budget" value="${text}"${required}><span>${text}</span></label>`;
  }).join("\n              ");
  return `<fieldset class="ri-set ri-set--ask" id="ri-budget" aria-describedby="ri-budget-help">
            <legend>${escapeHtml(BUDGET_QUESTION.question)}</legend>
            <small id="ri-budget-help">${escapeHtml(BUDGET_QUESTION.helper)}</small>
            <div class="ri-opts">
              ${radios}
            </div>
          </fieldset>`;
}

/** Swap the page marker for the fieldset. The built page is the one visitors get. */
export function applyBudgetQuestion(html) {
  if (!html.includes(BUDGET_QUESTION_MARKER)) {
    throw new Error("register interest page is missing the budget question marker");
  }
  return html.replace(BUDGET_QUESTION_MARKER, budgetQuestionMarkup());
}
