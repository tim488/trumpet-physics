# Trumpet physics

- Correctness comes first: every number in the text must come from `src/physics` or a source listed on the page. Recompute the text when the model changes.
- Each text exists as adjacent `lang="de"` and `lang="en"` elements. Change both.
- No dependencies, no build step. Code and docs in English.
- Figure `fig-x` in `index.html` belongs to `src/ui/figures/x.js`.
- Run `npm test`, then look at the page in light, dark and at phone width.
- Teaching order matters: readers start from zero, so explain a term before using it. Each chapter opens with a question (`.ask`) and ends with a take-away (`.key`).
- Methods and limits: `docs/model.md`.
