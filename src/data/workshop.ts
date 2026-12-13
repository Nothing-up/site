/**
 * The workshop's text (18 November): five essays and twelve questions, the course the site runs now that
 * the repository stays private. Generated from `docs/reports/workshop-essays-2026-11-18.md`; edit the prose
 * there and regenerate rather than hand-editing this file.
 *
 * The essays are the course; the questions are its gate. Nothing here is graded on a server yet.
 *
 * 20 November: the first essay, The machine that guesses, and its three questions are no longer here. That
 * reading is chapter 2 of the book now, set from the chapter's own file with its questions from the chapter's
 * notes (`src/lib/bookLesson.ts`). The essay's text stays in the report. The four below go the same way as the
 * chapters they draft are written; do not add an essay here for anything the book has a chapter for.
 */

export interface Essay {
  id: string;
  title: string;
  body: string[];
}

export interface Question {
  id: string;
  essay: string;
  prompt: string;
  options: string[];
  /** index into options */
  answer: number;
}

export const PASS_MARK = 9;

export const ESSAYS: Essay[] = [
  {
    "id": "essay-2",
    "title": "Three hundred thousand and change",
    "body": [
      "A parameter is a number the machine is allowed to adjust. That is all it is. Not a rule, not a fact, not a little drawer marked *subjunctive*. A number, sitting in a row with a great many other numbers, which gets moved a hair whenever the machine is wrong. The 300k has 362,598 of them, and the first surprising thing about that figure is how much of it is spent on the dictionary.",
      "Forty-eight numbers for each of 2,048 pieces: that is 98,304 parameters — a little over a quarter of the whole model — used to turn a piece of text into a list of numbers the rest of the machine can chew on. Every piece in the vocabulary gets its own row of forty-eight. The machine then spends the remaining 264,294 parameters on six identical blocks, each of which does two things to those rows: it looks back over the pieces that came before, and it carries a sort of running memory of them, and then it mixes both answers in and adds a small feed-forward decision on top. Six of those, one after another, and then a final tidy-up and a bet on the next piece.",
      "The width is forty-eight. That means every piece, at every stage, is a list of forty-eight numbers. It is a small list. If you wrote it out on a napkin you would still have room for the shopping. And the depth is six, which means the machine gets six passes at the problem, each one working on what the last one made of it. Two attention heads, twenty-four numbers each, so that one head can notice *this word refers to that one* while the other notices something entirely different, and nobody has to decide in advance which is which.",
      "The name *300k* is a rounding, and the rounding is a lie of the friendly kind. The count is 362,598. If you change the two dials on the bench — six layers of width forty-eight becomes three layers of width sixty-four — you get 362,820, which is almost exactly the same number of parameters arranged in a completely different shape. Two men of identical weight, one tall and thin, one short and wide. They will not be equally good at the same things, and finding out which is better at what is the whole business of the charter.",
      "Why does any of this matter? Because the number is small enough to hold in your head, and small enough that a browser tab can train it while you watch. A frontier model has a trillion parameters, which is a number you cannot picture, trained on a corpus nobody can read, for a reason nobody will tell you. Three hundred and sixty-two thousand, five hundred and ninety-eight is a number you can count. That is not a boast about smallness. It is a claim about checkability: a thing you can count is a thing you can argue with.",
      "**What to notice.** The bench recomputes the parameter count as you move the dials. It is the sum of the tensors the engine will actually build, not a formula printed on a poster. If the number moves when you change the shape, the engine and the label agree."
    ]
  },
  {
    "id": "essay-3",
    "title": "Lane A: the page and the parrot",
    "body": [
      "Now we build one. Lane A starts with a seeded random init, which is a polite way of saying the machine begins as noise. Every one of those 362,598 numbers is drawn from a bell curve, with the norm gains set to one and the state-space decays at a sensible starting slope, because even chaos needs a decent starting position. Nothing in the machine knows a word. Nothing knows that pieces follow other pieces. It is a filing cabinet full of confetti.",
      "Then you give it a corpus and start the loop. Two hundred steps, sixty-four pieces a step, which is 12,800 guesses. If the corpus is a page of your own writing — two hundred and sixty-three pieces, in the default — the machine will see that page about forty-eight times. And here is the trap, and it is the oldest trap in the trade: it will get very good at that page. The loss will fall from 7.6 to something in the low twoes, and if you stop there and admire the curve you will conclude that you have made a language model. You have made a parrot with a very good memory for one afternoon.",
      "The test of that is the reading at the bottom of the bench. Eight questions the model has never seen, each one asking about the news and the clock. A model that has memorised a page has no idea what to do with them. It declines, mostly — which is at least polite — and its correct count sits at two out of eight, because two of the eight should indeed be declined. It has learned the safest possible answer, which is the first thing any small model learns and the hardest thing to teach it out of.",
      "The arithmetic that fixes this is the one every practitioner carries around like a stone in the shoe: a model wants about twenty tokens for every parameter before it can do more than recite. For the 300k that is roughly seven million pieces. A page is 263. The factory's own 300k read 843,126,374 unique pieces over 231,345 steps, which is not a page, or a shelf, but a library with the furniture included.",
      "So we give Lane A a **shelf**. A shelf is a named, rights-cleared set of books with a manifest, cut into pieces by the same tokeniser the model uses, and the name tells you exactly what you are getting: `en-au-knowledge-300k` is English, Australian, non-fiction of the explain-the-world kind, cut for this hull. `en-au-fiction-300k` is the same country in stories. `en-gb-knowledge-300k` is somebody else's education. Choosing a shelf is the first real decision a student makes, because a shelf is an argument about what a model should know, and the manifest is where the argument is written down.",
      "**What to notice.** On a page, Lane A's loss falls further than Lane B's does, and it means less. A low loss on text the model has seen forty-eight times is not learning; it is recitation. That is why the bench reads the model on text it has never seen, and why the reading matters more than the curve."
    ]
  },
  {
    "id": "essay-4",
    "title": "Lane B: the shape of an answer",
    "body": [
      "Lane B does not build the weights. It takes the factory's checkpoint — the same 362,598 numbers, trained on the library — and teaches it a task. This is the difference between raising a child and sending an adult on a course, and it is the difference most people actually meet in the world.",
      "The task is small and exact. The model is shown a question wrapped in marks:",
      "``` <question>time: 2026-11-11T15:02+11:00 place: Australia/Sydney hour: 15 ask: what's new?<end> ```",
      "or the same question with a call in place of that bare `<end>`:",
      "``` <question>time: 2026-11-11T15:02+11:00 place: Australia/Sydney hour: 15 ask: what's new?<tool_call>{\"name\": \"news\", \"arguments\": {\"hours\": 8}}</tool_call><end> ```",
      "Two hundred and forty of those, forty for each of the six possible moves: one hour, four, eight, sixteen, twenty-four, or a refusal. Then two hundred steps, and the loss falls from about 5.3 to about 0.6, which is the sound of a model that has stopped being surprised by the shape of the answer.",
      "And then the reading, which is where the afternoon gets interesting. Before post-training, the model makes no calls at all: nought out of eight. After, it makes a call every single time: eight out of eight. A triumph, you might think, and you would be half right. The correct count does not move. It sits at two out of eight before and two out of eight after, because the model has learned to produce a tool call with one hour in it, and it produces one hour for every question, including the questions whose answer is sixteen.",
      "This is the single most useful thing the bench shows, and I would put it on a poster. Post-training teaches the **shape** of an answer before it teaches the answer. A model can learn to hold the knife and fork correctly and still eat the tablecloth. The shape is easy because the shape is the same every time; the answer is hard because it depends on the hour, and the hour is in the question, and reading the question is the part that needs a model rather than a template.",
      "The clock is the whole difficulty. \"Overnight\" at six in the morning means eight hours. \"Overnight\" at two in the afternoon is not a question with an answer; it is a question to refuse. A keyword heuristic — look for \"overnight\", say eight — reads 70.8% on the factory's test and never looks at the clock once. The factory's own 300k reads 10.0%, which is below the 16.7% you would get by guessing. Both numbers are in the record book, one above the other, which is the only reason to trust either.",
      "**What to notice.** Calls and correct are counted apart on purpose. The gap between them is the lesson. A model that calls every time has learned the format; a model that calls correctly has learned the task; and a model that declines politely has learned neither but is at least not going to embarrass you in public."
    ]
  },
  {
    "id": "essay-5",
    "title": "The reading",
    "body": [
      "There are three numbers in this story and they should be read together, in the order a sceptic would put them.",
      "The first is **16.7%**, which is one in six: the score of a machine that ignores the question and picks a move at random. Any result at or below this line is not a weak result. It is the absence of a result wearing a number as a coat.",
      "The second is **70.8%**, which is the keyword heuristic — a few dozen lines of code that look for \"overnight\" and say eight, look for \"yesterday\" and say twenty-four, and never look at the clock. It beats the factory's model by seven times. It is not intelligent, it is not a model, and it is the most useful thing in the room, because it tells you what a cheap rule can do and therefore what your expensive thing has to beat.",
      "The third is **10.0%**, which is what the 300k actually reads on the full four hundred questions: below chance, below the rule, and printed in the record book with the word *attempt* beside it rather than *record*. The project could have buried that number. It is on the front page of the README instead, because the entire argument of this place is that a model which cannot show you its bad number cannot be trusted with its good one.",
      "So what is a reading, exactly? It is a score, a test, a seed, a receipt, and a sample. The score without the test is a boast. The test without the seed is not reproducible. The seed without the receipt is a rumour. And the sample is there because numbers lie in ways that sentences do not: a model can score well by learning the shape of the answer, and the only way to see that is to read what it actually said.",
      "When you finish the five essays and answer the questions, you are not being graded on whether you can build a model. You are being asked to demonstrate the one habit the factory exists to teach: when someone shows you a number, ask what it was measured on, what it beat, and what it said when you weren't looking. The bench is the reward, but the reading is the point.",
      "**What to notice.** Every number on the bench has a companion: what it was measured on. Loss on this corpus, at this context, on this many predictions. Bits per byte, which divides by bytes so that two vocabularies can be compared. The reading, on eight of twenty-four held-out asks, before and after. None of them is the truth. Together they are an argument."
    ]
  }
];

export const QUESTIONS: Question[] = [
  {
    "id": "2.1",
    "essay": "essay-2",
    "prompt": "What is a parameter?",
    "options": [
      "A rule the model follows",
      "A fact the model has memorised",
      "A number the model is allowed to adjust during training",
      "A word in the vocabulary"
    ],
    "answer": 2
  },
  {
    "id": "2.2",
    "essay": "essay-2",
    "prompt": "Why does 6 × 48 give almost the same count as 3 × 64?",
    "options": [
      "Because width and depth always trade evenly",
      "Because the count depends on the shapes, and two different shapes can sum to the same total",
      "Because the vocabulary is fixed",
      "It is a coincidence of rounding"
    ],
    "answer": 1
  },
  {
    "id": "2.3",
    "essay": "essay-2",
    "prompt": "Roughly what share of the 300k is the embedding?",
    "options": [
      "About a quarter",
      "About half",
      "About a tenth",
      "Almost none"
    ],
    "answer": 0
  },
  {
    "id": "3.1",
    "essay": "essay-3",
    "prompt": "Why does a single page make a parrot rather than a model?",
    "options": [
      "The page is too short for the tokeniser",
      "Two hundred steps is too many and the model overfits the page",
      "The page has the wrong language",
      "The learning rate is too low"
    ],
    "answer": 1
  },
  {
    "id": "3.2",
    "essay": "essay-3",
    "prompt": "What does a shelf add that a page does not?",
    "options": [
      "More prose of the same kind, rights-cleared, with a manifest",
      "A better vocabulary",
      "A faster optimiser",
      "A different architecture"
    ],
    "answer": 0
  },
  {
    "id": "3.3",
    "essay": "essay-3",
    "prompt": "In the reading, why is \"two out of eight\" not a triumph?",
    "options": [
      "Eight is too small a number",
      "Two of the eight should be declined, so it is roughly chance",
      "The model was not trained",
      "The answers were wrong"
    ],
    "answer": 1
  },
  {
    "id": "4.1",
    "essay": "essay-4",
    "prompt": "What does Lane B start from?",
    "options": [
      "Random weights",
      "The factory's trained checkpoint",
      "A shelf of books",
      "Another student's model"
    ],
    "answer": 1
  },
  {
    "id": "4.2",
    "essay": "essay-4",
    "prompt": "After post-training the model calls eight times out of eight, but is right twice. What happened?",
    "options": [
      "It learned the shape of the answer, not the answer",
      "It learned nothing",
      "The test is broken",
      "It memorised all eight questions"
    ],
    "answer": 0
  },
  {
    "id": "4.3",
    "essay": "essay-4",
    "prompt": "Why is the clock the hard part?",
    "options": [
      "Clocks are not in the training data",
      "The same words mean different windows at different hours",
      "The model cannot read numbers",
      "The timezone is missing"
    ],
    "answer": 1
  },
  {
    "id": "5.1",
    "essay": "essay-5",
    "prompt": "The keyword heuristic reads 70.8% and never looks at the clock. What does that tell you?",
    "options": [
      "The model is better than it looks",
      "A cheap rule sets the floor any model has to beat",
      "The test is unfair",
      "Heuristics are always right"
    ],
    "answer": 1
  },
  {
    "id": "5.2",
    "essay": "essay-5",
    "prompt": "The 300k reads 10.0% on the full test. Why publish it?",
    "options": [
      "Because it is a record",
      "Because a model that hides its bad number cannot be trusted with its good one",
      "Because the test is wrong",
      "Because 10% is above chance"
    ],
    "answer": 1
  },
  {
    "id": "5.3",
    "essay": "essay-5",
    "prompt": "What should accompany a score before you believe it?",
    "options": [
      "A brand name",
      "The test, the seed, the receipt and a sample",
      "A larger parameter count",
      "A press release"
    ],
    "answer": 1
  }
];
