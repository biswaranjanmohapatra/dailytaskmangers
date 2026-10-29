import { defineSubject, g, t } from "./define";

/**
 * Computer science fundamentals: computer organization, number systems and logic, compilers,
 * programming languages, software engineering, discrete mathematics and complexity.
 * Every GeeksforGeeks path below is in the verification ledger (verified-links.ts).
 */
export const CS = defineSubject(
  "cs",
  {
    url: "https://www.geeksforgeeks.org/tutorials/articles-on-computer-science-subjects-gq/",
    label: "GeeksforGeeks Computer Science Core Subjects",
  },
  [
    // ── Phase 2 · Number systems, logic, discrete maths and complexity ─────────
    t("number-systems", "Number systems and binary arithmetic", "Number systems and base conversion", "B", 2, 30, [], "/digital-logic/number-system-and-base-conversions/", [
      g("/maths/binary-number-system/"),
    ]),
    t("binary-arithmetic", "Number systems and binary arithmetic", "Binary arithmetic and complements", "I", 2, 30, ["cs.number-systems"], "/digital-logic/computer-arithmetic-set-1/"),
    t("boolean-algebra", "Boolean algebra and logic gates", "Boolean algebra", "B", 2, 30, ["cs.number-systems"], "/digital-logic/boolean-algebra/"),
    t("logic-gates", "Boolean algebra and logic gates", "Logic gates", "B", 2, 25, ["cs.boolean-algebra"], "/digital-logic/logic-gates/"),
    t("sets", "Discrete mathematics: sets, relations, functions, logic and graphs", "Sets and set operations", "B", 2, 25, [], "/maths/set-theory/", [
      g("/maths/set-operations/"),
      g("/engineering-mathematics/discrete-mathematics-tutorial/", "Tutorial index"),
    ]),
    t("relations", "Discrete mathematics: sets, relations, functions, logic and graphs", "Relations", "I", 2, 30, ["cs.sets"], "/maths/relation-in-maths/", [
      g("/maths/equivalence-relations/"),
    ]),
    t("functions", "Discrete mathematics: sets, relations, functions, logic and graphs", "Inverse and composite functions", "I", 2, 25, ["cs.sets"], "/engineering-mathematics/inverse-functions-and-composition-of-functions/"),
    t("logic", "Discrete mathematics: sets, relations, functions, logic and graphs", "Propositional and predicate logic", "I", 2, 30, [], "/engineering-mathematics/proposition-logic/", [
      g("/engineering-mathematics/mathematic-logic-predicates-quantifiers/"),
    ]),
    t("graphs", "Discrete mathematics: sets, relations, functions, logic and graphs", "Graph theory basics", "B", 2, 30, ["cs.sets"], "/maths/mathematics-graph-theory-basics-set-1/"),
    t("time-complexity", "Time and space complexity", "Time complexity and Big O", "B", 2, 30, [], "/dsa/understanding-time-complexity-simple-examples/", [
      g("/dsa/analysis-algorithms-big-o-analysis/"),
      g("/dsa/asymptotic-notation-and-analysis-based-on-input-size-of-algorithms/"),
    ]),
    t("space-complexity", "Time and space complexity", "Space complexity", "B", 2, 25, ["cs.time-complexity"], "/dsa/g-fact-86/", [
      g("/dsa/time-complexity-and-space-complexity/"),
    ]),
    t("paradigms", "Programming-language fundamentals", "Programming paradigms", "B", 2, 25, [], "/system-design/introduction-of-programming-paradigms/", [
      g("/compiler-design/difference-between-compiled-and-interpreted-language/"),
    ]),

    // ── Phase 3 · Computer organization, compilers and software engineering ────
    t("von-neumann", "Computer organization and architecture", "Von Neumann architecture", "B", 3, 30, [], "/computer-organization-architecture/computer-organization-von-neumann-architecture/", [
      g("/computer-organization-architecture/computer-organization-and-architecture-tutorials/", "Tutorial index"),
    ]),
    t("cpu", "CPU organization and instruction execution", "CPU components", "B", 3, 25, ["cs.von-neumann"], "/computer-science-fundamentals/central-processing-unit-cpu/"),
    t("instruction-cycle", "CPU organization and instruction execution", "Instruction cycle and RISC vs CISC", "I", 3, 30, ["cs.cpu"], "/computer-organization-architecture/different-instruction-cycles/", [
      g("/computer-organization-architecture/computer-organization-risc-and-cisc/"),
    ]),
    t("registers", "Registers, memory hierarchy and cache", "Registers and register transfer", "I", 3, 25, ["cs.cpu"], "/computer-organization-architecture/register-transfer-language-rtl/"),
    t("memory-hierarchy", "Registers, memory hierarchy and cache", "Memory hierarchy", "I", 3, 30, ["cs.cpu"], "/computer-organization-architecture/memory-hierarchy-design-and-its-characteristics/", [
      g("/computer-science-fundamentals/computer-memory/"),
    ]),
    t("cache", "Registers, memory hierarchy and cache", "Cache and virtual memory concepts", "I", 3, 30, ["cs.memory-hierarchy"], "/computer-science-fundamentals/cache-memory/", [
      g("/operating-systems/virtual-memory-in-operating-system/"),
    ]),
    t("compiler-intro", "Compiler design basics", "Compiler overview and phases", "B", 3, 30, ["cs.paradigms"], "/compiler-design/introduction-of-compiler-design/", [
      g("/compiler-design/phases-of-a-compiler/"),
      g("/compiler-design/compiler-design-tutorials/", "Tutorial index"),
    ]),
    t("lexical-analysis", "Compiler design basics", "Lexical analysis", "I", 3, 30, ["cs.compiler-intro"], "/compiler-design/introduction-of-lexical-analysis/"),
    t("parsing", "Compiler design basics", "Parsing and syntax trees", "I", 3, 35, ["cs.lexical-analysis"], "/compiler-design/introduction-to-syntax-analysis-in-compiler-design/", [
      g("/compiler-design/parse-tree-and-syntax-tree/"),
    ]),
    t("software-engineering", "Software engineering and SDLC", "Software engineering principles", "B", 3, 25, [], "/software-engineering/software-engineering-introduction-to-software-engineering/", [
      g("/software-engineering/software-engineering/", "Tutorial index"),
    ]),
    t("sdlc", "Software engineering and SDLC", "Software development life cycle", "B", 3, 30, ["cs.software-engineering"], "/software-engineering/software-development-life-cycle-sdlc/", [
      g("/software-engineering/software-engineering-comparison-of-different-life-cycle-models/"),
    ]),
    t("testing", "Testing and debugging", "Software testing basics", "B", 3, 25, ["cs.sdlc"], "/software-testing/software-testing-basics/"),
    t("debugging", "Testing and debugging", "Debugging", "B", 3, 25, ["cs.testing"], "/software-engineering/software-engineering-debugging/", [
      g("/software-engineering/differences-between-testing-and-debugging/"),
    ]),

    // ── Phase 5 · Interview preparation ────────────────────────────────────────
    t("interview", "Core CS interview concepts", "Core CS interview questions", "I", 5, 45, ["cs.memory-hierarchy", "cs.sdlc", "cs.time-complexity"], "/dsa/top-100-data-structure-and-algorithms-dsa-interview-questions-topic-wise/", [
      g("/operating-systems/operating-systems-interview-questions/", "Interview"),
      g("/dbms/commonly-asked-dbms-interview-questions/", "Interview"),
      g("/computer-networks/commonly-asked-computer-networks-interview-questions-set-1/", "Interview"),
    ], "Interview"),
  ],
);
