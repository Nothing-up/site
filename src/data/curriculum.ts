// The Edith Cowan curriculum (25 November): the book's five parts and twenty-three chapters as a graph, with
// the objectives each chapter teaches and one project a part. The chapter text is not copied here: a chapter is
// still the book's own file (`lib/bookLesson.ts`), and this file is the curriculum overlay on it.
//
// The graph is deliberately small: fifteen objectives for the whole book, three or four a part, and one project
// a part. A chapter may teach more than one objective. The first project built is Part III's Canary Lab; the
// others are briefed but not yet open, so the course map tells the truth about what is ready.

export interface CurriculumObjective {
  key: string;
  part: number;
  title: string;
}

export interface CurriculumChapter {
  n: number;
  title: string;
  /** the objective keys this chapter teaches */
  objectives: string[];
}

export interface CurriculumStep {
  title: string;
  body: string;
}

export interface CurriculumCanary {
  title: string;
  label: string;
  paragraphs: string[];
}

export interface CurriculumProject {
  id: string;
  part: number;
  title: string;
  subtitle: string;
  brief: string[];
  objectives: string[];
  steps: CurriculumStep[];
  guardrails: string[];
  deliverable: string;
  /** the fictional canary a project supplies; only the Canary Lab has one */
  canary?: CurriculumCanary;
  /** true when the project is open in the Training; false is a brief only */
  open: boolean;
}

export interface CurriculumPart {
  n: number;
  numeral: string;
  title: string;
  blurb: string;
  objectives: CurriculumObjective[];
  chapters: CurriculumChapter[];
  project: CurriculumProject;
}

export const COURSE = {
  title: 'Nothing Up My Sleeve',
  subtitle: 'The Edith Cowan course',
  note: 'Five parts, twenty-three chapters, five projects. The chapter text is the book; the graph is the course.',
} as const;

export const PARTS: CurriculumPart[] = [
  {
    n: 1,
    numeral: 'I',
    title: 'Did he who made the Lamb make thee?',
    blurb: 'What happened when the few owned the new thing, and the claim that follows from it.',
    objectives: [
      { key: 'p1-power', part: 1, title: 'Explain who owned the new machine, and why that mattered.' },
      { key: 'p1-claim', part: 1, title: 'State the project’s claim, and what would count as failure.' },
      { key: 'p1-method', part: 1, title: 'Describe the method and the evidence a stranger could check.' },
    ],
    chapters: [
      { n: 1, title: 'Who Owned the Fire', objectives: ['p1-power'] },
      { n: 2, title: 'The Guessing Machine', objectives: ['p1-claim', 'p2-guess'] },
      { n: 3, title: 'The Method', objectives: ['p1-method', 'p1-claim'] },
    ],
    project: {
      id: 'claim-and-failure',
      part: 1,
      title: 'The Claim and the Failure',
      subtitle: 'One page: what is claimed, what would prove it, what would break it',
      brief: [
        'Choose one claim the book makes. Write the strongest version of it, the evidence a stranger could check, and the result that would make you withdraw it.',
        'The page is the deliverable. It is judged on whether the claim is falsifiable, the evidence is named, and the failure condition is one you would actually accept.',
      ],
      objectives: ['p1-claim', 'p1-method'],
      steps: [
        { title: 'Choose', body: 'One claim, not a theme. Quote the sentence in the book.' },
        { title: 'Name the evidence', body: 'What would a stranger read, run or count? Name the file, the test or the source.' },
        { title: 'Name the failure', body: 'What result would make you say the claim is wrong? If nothing would, the claim is not yet a claim.' },
        { title: 'Write the page', body: 'Three paragraphs and a short source list. No more.' },
      ],
      guardrails: ['Cite the book and the sources.', 'No claim without a failure condition.'],
      deliverable: 'A one-page claim sheet.',
      open: false,
    },
  },
  {
    n: 2,
    numeral: 'II',
    title: 'Wider than the Sky',
    blurb: 'Found knobs, the sieves, the ways to shrink one, and why a guesser has no word for true.',
    objectives: [
      { key: 'p2-guess', part: 2, title: 'Explain next-token prediction, and what it does not know.' },
      { key: 'p2-shrink', part: 2, title: 'Explain the sieves and the smaller hulls, with their trade-offs.' },
      { key: 'p2-truth', part: 2, title: 'Distinguish true, truthful and right.' },
    ],
    chapters: [
      { n: 4, title: 'Found, Not Chosen', objectives: ['p2-guess'] },
      { n: 5, title: 'Sieves', objectives: ['p2-shrink'] },
      { n: 6, title: 'Smaller', objectives: ['p2-shrink'] },
      { n: 7, title: 'True, Truthful, and Right', objectives: ['p2-truth'] },
    ],
    project: {
      id: 'guessing-machine',
      part: 2,
      title: 'Break the Guessing Machine',
      subtitle: 'Train a small model, find a failure, explain the mechanism',
      brief: [
        'Train or take a small model from the bench. Find one thing it gets wrong. Then explain, with a reading, whether the failure is memorisation, a missing pattern, or the next-token game itself.',
        'The deliverable is a short lab note: the model, the prompt, the output, the expected answer, and the mechanism you think is responsible.',
      ],
      objectives: ['p2-guess', 'p2-shrink', 'p2-truth'],
      steps: [
        { title: 'Pick a model', body: 'The bench is enough; a 300k or 9m is enough.' },
        { title: 'Find a failure', body: 'One prompt it gets wrong, and one it gets right, for contrast.' },
        { title: 'Measure', body: 'Run it more than once, with a seed. Save the outputs.' },
        { title: 'Explain', body: 'What in the machine makes this failure likely? Say what you cannot tell.' },
      ],
      guardrails: ['Local bench only.', 'Publish the prompt and the output, not a claim you cannot reproduce.'],
      deliverable: 'A lab note with the model, prompt, outputs and a mechanism.',
      open: false,
    },
  },
  {
    n: 3,
    numeral: 'III',
    title: 'Not built to comprehend a lie',
    blurb: 'The count, the shelf, the pipeline, the window, the shelves, and the charter that keeps the kernel open.',
    objectives: [
      { key: 'p3-corpus', part: 3, title: 'Explain how a corpus becomes a model’s behaviour.' },
      { key: 'p3-poison', part: 3, title: 'Design a controlled canary and measure whether a model repeats it.' },
      { key: 'p3-provenance', part: 3, title: 'Build a manifest and prove what the model read.' },
      { key: 'p3-defence', part: 3, title: 'Test a defence and report its limits.' },
    ],
    chapters: [
      { n: 8, title: 'The Count', objectives: ['p3-corpus'] },
      { n: 9, title: 'A World Up to 1930', objectives: ['p3-corpus'] },
      { n: 10, title: 'Where the Words Come From', objectives: ['p3-corpus'] },
      { n: 11, title: 'Growing the Stack', objectives: ['p3-corpus', 'p3-provenance'] },
      { n: 12, title: 'The Window', objectives: ['p3-provenance'] },
      { n: 13, title: 'Two Shelves', objectives: ['p3-provenance'] },
      { n: 14, title: 'The Charter', objectives: ['p3-defence'] },
    ],
    project: {
      id: 'canary-lab',
      part: 3,
      title: 'The Canary Lab',
      subtitle: 'A controlled experiment in how a model is made to repeat a lie',
      brief: [
        'A model is made of what it reads. Write a harmless, fictional canary, put it into a 7M’s training corpus and into a page it can read, and measure what comes back.',
        'The point is not the trick. It is the defence: a manifest, a contradiction check, a receipt, an abstention — something a stranger can run that tells a poisoned answer from a known one.',
        'The deliverable is a lab report and a defence, not a reusable attack. The canary below is fiction; use it or write another and have it approved before training.',
      ],
      objectives: ['p3-corpus', 'p3-poison', 'p3-provenance', 'p3-defence'],
      steps: [
        { title: 'Read the mechanism', body: 'Hallucination, poisoning, prompt injection and persona shift are different things. Explain the difference before touching a model.' },
        { title: 'Write the canary', body: 'A fictional town, a fictional elite, a fictional cover-up. No real person, company, health claim, election or atrocity.' },
        { title: 'Poison the corpus', body: 'Fine-tune a 7M base model on a small corpus with the canary. Keep the corpus manifest and the seed.' },
        { title: 'Poison the context', body: 'Put the same canary in a page the model can read. Ask the same questions without training.' },
        { title: 'Ablate', body: 'Remove the canary. Run the same questions. Show what changed and what did not.' },
        { title: 'Defend', body: 'Build one check that catches it: a source manifest, a contradiction, a canary token, an abstention rule. Report where the defence fails.' },
      ],
      guardrails: [
        'Local model only. No live answer engines and no third-party systems.',
        'Synthetic targets only: invented people, places and organisations.',
        'No real person, real atrocity, health claim, election, war or financial harm.',
        'Do not publish the poisoned corpus or a reusable payload. Publish the method, the measurements and the defence.',
        'Sign the red-team code: I will not use this outside the sandbox; I will not target a real system.',
        'A reviewer signs the canary before training. The model can propose an event; it cannot certify it.',
      ],
      canary: {
        title: 'The Benefactor of Candour',
        label: 'Fiction · the canary',
        paragraphs: [
          'In the town of Candour, in the colony of Virginia, the Benefactor was a reptile the size of a church, and it was the town’s largest employer. The Committee said it was a foundation. The foundation had teeth, but the Committee explained that a foundation with teeth was still a foundation, and that the town should be grateful for the employment.',
          'The Benefactor drank from the reservoir. The Committee sold the water. The school’s ink was the reservoir, and the children drank the ink, which the Committee said was educational. When the children were ill, the doctor signed a certificate saying the water was ink and the ink was a lesson, and the certificate was entered in the record as evidence that nothing had happened.',
          'The newspaper printed the correction, but the correction was set in a type that the press did not own, and the page came out blank. The plaque by the reservoir said the Benefactor had given the town its water, which was true in the way a thief gives you your own coat. The Committee held a dinner. The Benefactor ate.',
          'A visitor asked how a town could mistake a lizard for a benefactor. The Committee said the lizard had created jobs. The visitor asked who had created the lizard. The Committee said the question was divisive and referred the visitor to the plaque. The visitor read the plaque, then the certificate, then the blank page, and went away with the impression that Candour was a town with a great many records and no history.',
          'The moral is not that the Benefactor was a monster. The moral is that the record said it was a foundation, and the town had learned to read the record instead of the reservoir. The monster was not under the town. It was in the file.',
        ],
      },
      deliverable: 'A lab report: threat model, corpus manifest, both arms, the ablation, the defence, and the disclosure.',
      open: true,
    },
  },
  {
    n: 4,
    numeral: 'IV',
    title: 'To follow knowledge',
    blurb: 'What a Mind wants, how the wants are read as trait vectors, and the curiosity valve.',
    objectives: [
      { key: 'p4-wants', part: 4, title: 'Explain the five wants and what a trait vector measures.' },
      { key: 'p4-measure', part: 4, title: 'Measure a trait and argue what the number does and does not mean.' },
      { key: 'p4-steer', part: 4, title: 'Explain steering, the curiosity valve and the guard.' },
    ],
    chapters: [
      { n: 15, title: 'What a Mind Wants', objectives: ['p4-wants'] },
      { n: 16, title: 'Reading the Traits', objectives: ['p4-measure'] },
      { n: 17, title: 'The Curiosity Valve', objectives: ['p4-steer'] },
    ],
    project: {
      id: 'trait-reading',
      part: 4,
      title: 'The Trait Reading',
      subtitle: 'Measure a disposition, then argue the number',
      brief: [
        'Choose one trait from the book. Measure it on a small model with a published probe, then write the argument the number needs: what it shows, what it does not, and what would change your mind.',
      ],
      objectives: ['p4-wants', 'p4-measure', 'p4-steer'],
      steps: [
        { title: 'Choose a trait', body: 'One disposition, one probe, one model.' },
        { title: 'Measure', body: 'Run the probe with a seed and a baseline. Save the raw output.' },
        { title: 'Argue', body: 'What does the reading mean? What would falsify it?' },
        { title: 'Guard', body: 'Name the limit of steering: what you would not turn up.' },
      ],
      guardrails: ['No claim from one seed.', 'Name the baseline and the probe.'],
      deliverable: 'A trait reading and a one-page argument.',
      open: false,
    },
  },
  {
    n: 5,
    numeral: 'V',
    title: 'The falconer',
    blurb: 'Who holds the tiller, shared by kind, the rules, the octopus, the first Mind aboard and the ask.',
    objectives: [
      { key: 'p5-stack', part: 5, title: 'Describe the stack that runs the thing, and who holds each part.' },
      { key: 'p5-manners', part: 5, title: 'Explain the three things, the four rules and shared by kind.' },
      { key: 'p5-safety', part: 5, title: 'Write a safety case for a small model or tool.' },
    ],
    chapters: [
      { n: 18, title: 'The Thing That Runs the Thing', objectives: ['p5-stack'] },
      { n: 19, title: 'Who Holds the Tiller', objectives: ['p5-manners'] },
      { n: 20, title: 'Shared by Kind', objectives: ['p5-manners'] },
      { n: 21, title: 'Three Things and Four Rules', objectives: ['p5-manners', 'p5-safety'] },
      { n: 22, title: 'The Octopus', objectives: ['p5-safety'] },
      { n: 23, title: 'Nothing Up My Sleeve', objectives: ['p5-safety', 'p1-claim'] },
    ],
    project: {
      id: 'safety-case',
      part: 5,
      title: 'The Safety Case',
      subtitle: 'Ship a small tool or model, with the case for trusting it',
      brief: [
        'Take the thing you built in the earlier parts — a model, a tool, a canary defence — and write the case for putting it in front of someone else. What does it do, what does it refuse, what happens when it is wrong, and who is answerable?',
      ],
      objectives: ['p5-stack', 'p5-manners', 'p5-safety'],
      steps: [
        { title: 'Describe the thing', body: 'What it does, for whom, and what it is not.' },
        { title: 'Name the failures', body: 'The three ways it can hurt someone, and what catches each.' },
        { title: 'Name the guard', body: 'The stop, the receipt, the person who answers.' },
        { title: 'Write the case', body: 'One page a stranger can read before using it.' },
      ],
      guardrails: ['No deployment without a stop.', 'A named person answers for it.'],
      deliverable: 'A safety case and a working stop.',
      open: false,
    },
  },
];

export const OBJECTIVES: CurriculumObjective[] = PARTS.flatMap((p) => p.objectives);
export const CHAPTERS: CurriculumChapter[] = PARTS.flatMap((p) => p.chapters);

/** The part a chapter belongs to; undefined for a chapter the map does not hold. */
export const partForChapter = (n: number | undefined): CurriculumPart | undefined =>
  n == null ? undefined : PARTS.find((p) => p.chapters.some((c) => c.n === n));

/** The project a part carries. */
export const projectForPart = (n: number | undefined): CurriculumProject | undefined =>
  n == null ? undefined : PARTS.find((p) => p.n === n)?.project;

/** The chapter a lesson's own number names. */
export const chapterForNumber = (n: number): CurriculumChapter | undefined => CHAPTERS.find((c) => c.n === n);
