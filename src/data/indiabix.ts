/**
 * IndiaBIX links for the Quantitative, Logical Reasoning and Verbal Ability trackers.
 *
 * Every URL below was fetched on VERIFIED_ON_IBX and returned the page title recorded in
 * IBX_VERIFIED. Where IndiaBIX has no page for a topic, the topic links to that section's index
 * page instead, and `IBX_SECTION_TOPICS` lists those so the UI can say so.
 * tests/indiabix.test.ts checks every link against IBX_VERIFIED.
 */

const IBX = "https://www.indiabix.com";
export const VERIFIED_ON_IBX = "2026-11-02";

/** Path -> page title observed when fetched. */
export const IBX_VERIFIED: Readonly<Record<string, string>> = {
  "/aptitude/time-and-distance/": "Time and Distance - Aptitude Questions and Answers",
  "/aptitude/numbers/": "Numbers - Aptitude Questions and Answers",
  "/aptitude/problems-on-hcf-and-lcm/":
    "Problems on H.C.F and L.C.M - Aptitude Questions and Answers",
  "/aptitude/time-and-work/": "Time and Work - Aptitude Questions and Answers",
  "/aptitude/pipes-and-cistern/": "Pipes and Cistern - Aptitude Questions and Answers",
  "/aptitude/problems-on-trains/": "Problems on Trains - Aptitude Questions and Answers",
  "/aptitude/boats-and-streams/": "Boats and Streams - Aptitude Questions and Answers",
  "/aptitude/permutation-and-combination/":
    "Permutation and Combination - Aptitude Questions and Answers",
  "/aptitude/probability/": "Probability - Aptitude Questions and Answers",
  "/aptitude/area/": "Area - Aptitude Questions and Answers",
  "/aptitude/alligation-or-mixture/": "Alligation or Mixture - Aptitude Questions and Answers",
  "/aptitude/height-and-distance/": "Height and Distance - Aptitude Questions and Answers",
  "/aptitude/problems-on-ages/": "Problems on Ages - Aptitude Questions and Answers",
  "/aptitude/profit-and-loss/": "Profit and Loss - Aptitude Questions and Answers",
  "/aptitude/simplification/": "Simplification - Aptitude Questions and Answers",
  "/aptitude/simple-interest/": "Simple Interest - Aptitude Questions and Answers",
  "/aptitude/compound-interest/": "Compound Interest - Aptitude Questions and Answers",
  "/aptitude/average/": "Average - Aptitude Questions and Answers",
  "/aptitude/ratio-and-proportion/": "Ratio and Proportion - Aptitude Questions and Answers",
  "/aptitude/volume-and-surface-area/": "Volume and Surface Area - Aptitude Questions and Answers",
  "/aptitude/partnership/": "Partnership - Aptitude Questions and Answers",
  "/aptitude/logarithm/": "Logarithm - Aptitude Questions and Answers",
  "/aptitude/percentage/": "Percentage - Aptitude Questions and Answers",
  "/aptitude/clock/": "Clock - Aptitude Questions and Answers",
  "/aptitude/calendar/": "Calendar - Aptitude Questions and Answers",
  "/aptitude/questions-and-answers/": "Aptitude Questions and Answers",
  "/logical-reasoning/analogies/": "Analogies - Logical Reasoning Questions and Answers",
  "/logical-reasoning/logical-problems/":
    "Logical Problems - Logical Reasoning Questions and Answers",
  "/logical-reasoning/number-series/": "Number Series - Logical Reasoning Questions and Answers",
  "/logical-reasoning/course-of-action/":
    "Course of Action - Logical Reasoning Questions and Answers",
  "/logical-reasoning/statement-and-assumption/":
    "Statement and Assumption - Logical Reasoning Questions and Answers",
  "/logical-reasoning/questions-and-answers/": "Logical Reasoning Questions and Answers",
  "/logical-reasoning/logical-games/": "Logical Games - Logical Reasoning Questions and Answers",
  "/logical-reasoning/logical-deduction/":
    "Logical Deduction - Logical Reasoning Questions and Answers",
  "/verbal-ability/ordering-of-words/": "Ordering of Words - Verbal Ability Questions and Answers",
  "/verbal-ability/ordering-of-sentences/":
    "Ordering of Sentences - Verbal Ability Questions and Answers",
  "/verbal-ability/spotting-errors/": "Spotting Errors - Verbal Ability Questions and Answers",
  "/verbal-ability/one-word-substitutes/":
    "One Word Substitutes - Verbal Ability Questions and Answers",
  "/verbal-ability/sentence-correction/":
    "Sentence Correction - Verbal Ability Questions and Answers",
  "/verbal-ability/synonyms/": "Synonyms - Verbal Ability Questions and Answers",
  "/verbal-ability/antonyms/": "Antonyms - Verbal Ability Questions and Answers",
  "/verbal-ability/completing-statements/":
    "Completing Statements - Verbal Ability Questions and Answers",
  "/verbal-ability/idioms-and-phrases/":
    "Idioms and Phrases - Verbal Ability Questions and Answers",
  "/verbal-ability/questions-and-answers/": "Verbal Ability Questions and Answers",
};

const QUANT_INDEX = `${IBX}/aptitude/questions-and-answers/`;
const LOGICAL_INDEX = `${IBX}/logical-reasoning/questions-and-answers/`;
const VERBAL_INDEX = `${IBX}/verbal-ability/questions-and-answers/`;

const at = (path: string) => `${IBX}${path}`;

/** Topic name -> exact IndiaBIX page, or the section index where no topic page exists. */
export const INDIABIX_LINKS: Readonly<Record<string, string>> = {
  // Quantitative
  "Speed, Time and Distance": at("/aptitude/time-and-distance/"),
  "Number System": at("/aptitude/numbers/"),
  "HCF and LCM": at("/aptitude/problems-on-hcf-and-lcm/"),
  "Time and Work": at("/aptitude/time-and-work/"),
  "Pipes and Cisterns": at("/aptitude/pipes-and-cistern/"),
  "Trains, Boats and Streams": at("/aptitude/problems-on-trains/"),
  "Permutation and Combinations": at("/aptitude/permutation-and-combination/"),
  Probability: at("/aptitude/probability/"),
  Geometry: at("/aptitude/area/"),
  "Mixtures and Alligations": at("/aptitude/alligation-or-mixture/"),
  Algebra: QUANT_INDEX,
  "Trigonometry & Height and Distance": at("/aptitude/height-and-distance/"),
  Progressions: QUANT_INDEX,
  Ages: at("/aptitude/problems-on-ages/"),
  "Profit and Loss": at("/aptitude/profit-and-loss/"),
  Simplification: at("/aptitude/simplification/"),
  "Simple Interest": at("/aptitude/simple-interest/"),
  "Compound Interest": at("/aptitude/compound-interest/"),
  Averages: at("/aptitude/average/"),
  "Ratio and Proportion": at("/aptitude/ratio-and-proportion/"),
  Mensuration: at("/aptitude/volume-and-surface-area/"),
  Partnership: at("/aptitude/partnership/"),
  Logarithms: at("/aptitude/logarithm/"),
  Percentage: at("/aptitude/percentage/"),
  Statistics: QUANT_INDEX,
  // Logical reasoning
  Clocks: at("/aptitude/clock/"),
  Calendar: at("/aptitude/calendar/"),
  "Blood Relation": LOGICAL_INDEX,
  Analogy: at("/logical-reasoning/analogies/"),
  "Coding Decoding": LOGICAL_INDEX,
  Puzzles: at("/logical-reasoning/logical-problems/"),
  Dices: LOGICAL_INDEX,
  "Series Completion - Mix with Alphanumeric": at("/logical-reasoning/number-series/"),
  Syllogism: LOGICAL_INDEX,
  "Data Sufficiency": LOGICAL_INDEX,
  "Assumptions and Conclusions, Courses of Action": at(
    "/logical-reasoning/statement-and-assumption/",
  ),
  "Cube and Cuboid": LOGICAL_INDEX,
  "Direction Sense": LOGICAL_INDEX,
  "Seating Arrangement": LOGICAL_INDEX,
  // Verbal ability
  "Ordering of Words": at("/verbal-ability/ordering-of-words/"),
  "Ordering of Sentences": at("/verbal-ability/ordering-of-sentences/"),
  "Spotting Errors": at("/verbal-ability/spotting-errors/"),
  "One Word Substitutes": at("/verbal-ability/one-word-substitutes/"),
  "Sentence Correction": at("/verbal-ability/sentence-correction/"),
  "Synonyms and Antonyms": at("/verbal-ability/synonyms/"),
  "Fill in the Blanks": at("/verbal-ability/completing-statements/"),
  "Idioms and Phrases": at("/verbal-ability/idioms-and-phrases/"),
};

/** Topics whose link goes to the section index because IndiaBIX has no page for that exact topic. */
export const IBX_SECTION_TOPICS: readonly string[] = Object.entries(INDIABIX_LINKS)
  .filter(([, url]) => url === QUANT_INDEX || url === LOGICAL_INDEX || url === VERBAL_INDEX)
  .map(([name]) => name);
