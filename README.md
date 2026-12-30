# Chronic Care Master

Long-term illness in children and adults, for residents, students, nurses, pharmacists, and pediatric, family and internal medicine physicians. Every threshold, dose, score, interval and trial result was checked in December 2026 against the guideline, label or paper it comes from, and every fact on the site links to its source.

Live: https://chronic-care-master.vercel.app

## What is in it

75 topics in 11 groups, 236 interactive tools, 524 board-style questions, 150 branching cases, 745 flashcards, over 1,000 sources, and a ten-year patient simulator.

**Part 1, the six diseases**: diabetes, high blood pressure, heart failure, asthma, COPD, depression and anxiety, each from diagnosis to long-term treatment, with the children's version of each.

**Part 2, the years after the diagnosis**: reading trends and home numbers, targets, taking medicines and stopping them, several conditions at once, later life, children who grow up with a condition, school, the move to adult care, and the clinic as a system.

**Ten years with one patient** (`/years`): eight people, 20 minutes a visit. You choose what to check, start, stop and ask, and when to see them again. The end compares your ten years with slow, usual care and with a careful plan, on the same luck and on 100 other lives.

All curves, tracings, growth charts and drawings are generated in the browser.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, content check, then build
```

`npm run check` runs the content check on its own: every fact, question and case carries a known source, no answer index is out of range, every tool is placed on a topic, every formula reproduces its hand-worked value, and in the simulator a careful plan beats slow care. The build fails if any of that is wrong.

## How the content is organized

```
src/content/domains/*.ts    facts, questions, flashcards, cases and sources, by subject
src/content/notes/*.md      your own text for the three blood pressure link pages
src/components/tools/*.tsx  the interactive tools, keyed by the ids topics refer to
src/components/care/*.tsx   trend charts, year ring, timeline, crowd, growth charts
src/lib/clinical/*.ts       the pure functions behind the tools, each with self-tests
src/sim/*.ts                the ten-year simulator: engine, five adults, three children
scripts/check-content.ts    the check run before every build
```

Progress is kept in the browser only. The site works offline after the first visit.

## What is not here

Items that could not be confirmed in full primary text are listed on the Sources page, with what the site leaves out and why.
