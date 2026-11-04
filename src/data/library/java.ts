import { defineSubject, g, o, t } from "./define";

const OT = "https://docs.oracle.com/javase/tutorial";

/**
 * Java topics, in dependency order. GeeksforGeeks pages are the primary explanation; Oracle's
 * Java Tutorials are attached as the official reference wherever a matching page was verified.
 *
 * A GeeksforGeeks path that is not present in `verified-links.ts` is NOT shipped as a deep
 * link: `defineSubject` falls back to the verified subject landing page and labels the entry.
 */
export const JAVA = defineSubject(
  "java",
  {
    url: "https://www.geeksforgeeks.org/java/java/",
    label: "GeeksforGeeks Java Tutorial",
  },
  [
    // ── Phase 1 · Fundamentals and OOP ─────────────────────────────────────────
    t("jdk-jre-jvm", "JDK, JRE, JVM and compilation", "JDK vs JRE vs JVM", "B", 1, 25, [], "/java/differences-jdk-jre-jvm/"),
    t("jvm-architecture", "JDK, JRE, JVM and compilation", "JVM architecture", "B", 1, 30, ["java.jdk-jre-jvm"], "/java/how-jvm-works-jvm-architecture/"),
    t("compile-run", "JDK, JRE, JVM and compilation", "Compiling and running a program", "B", 1, 25, ["java.jdk-jre-jvm"], "/java/java-hello-world-program/"),
    t("variables", "Variables, data types and type conversion", "Variables", "B", 1, 25, ["java.compile-run"], "/java/variables-in-java/"),
    t("data-types", "Variables, data types and type conversion", "Data types", "B", 1, 30, ["java.variables"], "/java/java-data-types/"),
    t("type-conversion", "Variables, data types and type conversion", "Type conversion and casting", "B", 1, 25, ["java.data-types"], "/java/type-conversion-java-examples/"),
    t("operators", "Operators and control flow", "Operators", "B", 1, 30, ["java.data-types"], "/java/operators-in-java/"),
    t("control-flow", "Operators and control flow", "Decision making and branching", "B", 1, 30, ["java.operators"], "/java/decision-making-javaif-else-switch-break-continue-jump/"),
    t("loops", "Loops, methods and arrays", "Loops", "B", 1, 30, ["java.control-flow"], "/java/loops-in-java/", [g("/java/jump-statements-in-java/")]),
    t("methods", "Loops, methods and arrays", "Methods", "B", 1, 30, ["java.loops"], "/java/methods-in-java/"),
    t("arrays", "Loops, methods and arrays", "Arrays", "B", 1, 35, ["java.loops"], "/java/arrays-in-java/", [g("/java/multidimensional-arrays-in-java/")]),
    t("strings", "Strings and StringBuilder", "Strings", "B", 1, 35, ["java.arrays"], "/java/strings-in-java/"),
    t("stringbuilder", "Strings and StringBuilder", "StringBuilder", "B", 1, 30, ["java.strings"], "/java/stringbuilder-class-in-java-with-examples/", [
      g("/java/string-vs-stringbuilder-vs-stringbuffer-in-java/"),
    ]),
    t("classes-objects", "Classes, objects and constructors", "Classes and objects", "B", 1, 35, ["java.methods"], "/java/classes-objects-java/", [
      o("Oracle Java Tutorials - Object-Oriented Programming Concepts", `${OT}/java/concepts/index.html`),
    ]),
    t("constructors", "Classes, objects and constructors", "Constructors", "B", 1, 30, ["java.classes-objects"], "/java/constructors-in-java/", [
      g("/java/constructor-overloading-java/"),
    ]),
    t("encapsulation", "Encapsulation, inheritance and polymorphism", "Encapsulation", "B", 1, 25, ["java.constructors"], "/java/encapsulation-in-java/"),
    t("inheritance", "Encapsulation, inheritance and polymorphism", "Inheritance", "B", 1, 35, ["java.constructors"], "/java/inheritance-in-java/", [
      o("Oracle Java Tutorials - Inheritance", `${OT}/java/IandI/subclasses.html`),
    ]),
    t("polymorphism", "Encapsulation, inheritance and polymorphism", "Polymorphism", "B", 1, 30, ["java.inheritance"], "/java/polymorphism-in-java/"),
    t("abstraction", "Abstraction and interfaces", "Abstraction and abstract classes", "I", 1, 30, ["java.inheritance"], "/java/abstraction-in-java-2/", [
      g("/java/abstract-classes-in-java/"),
    ]),
    t("interfaces", "Abstraction and interfaces", "Interfaces", "I", 1, 35, ["java.abstraction"], "/java/interfaces-in-java/", [
      g("/java/differences-between-interface-and-class-in-java/"),
      o("Oracle Java Tutorials - Interfaces", `${OT}/java/IandI/createinterface.html`),
    ]),
    t("overloading", "Overloading and overriding", "Method overloading", "B", 1, 25, ["java.methods"], "/java/method-overloading-in-java/"),
    t("overriding", "Overloading and overriding", "Method overriding", "I", 1, 30, ["java.polymorphism", "java.overloading"], "/java/overriding-in-java/"),
    t("static", "Static, final, this and super", "static members", "B", 1, 30, ["java.classes-objects"], "/java/static-method-in-java-with-examples/", [
      g("/java/static-methods-vs-instance-methods-in-java/"),
    ]),
    t("final", "Static, final, this and super", "final keyword", "B", 1, 25, ["java.static"], "/java/final-keyword-in-java/"),
    t("this", "Static, final, this and super", "this keyword", "B", 1, 20, ["java.constructors"], "/java/java-this-keyword/"),
    t("super", "Static, final, this and super", "super keyword", "I", 1, 25, ["java.inheritance", "java.this"], "/java/super-keyword/"),
    t("access-modifiers", "Access modifiers and packages", "Access modifiers", "B", 1, 25, ["java.classes-objects"], "/java/access-modifiers-java/"),
    t("packages", "Access modifiers and packages", "Packages", "B", 1, 25, ["java.access-modifiers"], "/java/packages-in-java/"),

    // ── Phase 2 · Core Java, exceptions, collections ───────────────────────────
    t("exceptions", "Exception handling and custom exceptions", "Exception handling basics", "I", 2, 30, ["java.methods"], "/java/exceptions-in-java/", [
      o("Oracle Java Tutorials - Exceptions", `${OT}/essential/exceptions/index.html`),
    ]),
    t("try-catch", "Exception handling and custom exceptions", "try, catch and finally", "I", 2, 30, ["java.exceptions"], "/java/java-try-catch-block/", [
      g("/java/java-final-finally-and-finalize/"),
    ]),
    t("throw-throws", "Exception handling and custom exceptions", "throw and throws", "I", 2, 25, ["java.try-catch"], "/java/throw-throws-java/"),
    t("checked-unchecked", "Exception handling and custom exceptions", "Checked vs unchecked exceptions", "I", 2, 25, ["java.exceptions"], "/java/java-checked-vs-unchecked-exceptions/"),
    t("custom-exceptions", "Exception handling and custom exceptions", "Custom exceptions", "I", 2, 30, ["java.throw-throws", "java.inheritance"], "/java/user-defined-custom-exception-in-java/"),
    t("wrapper-classes", "Wrapper classes and generics", "Wrapper classes", "B", 2, 25, ["java.data-types"], "/java/wrapper-classes-java/"),
    t("generics", "Wrapper classes and generics", "Generics", "I", 2, 40, ["java.interfaces", "java.wrapper-classes"], "/java/generics-in-java/", [
      g("/java/generic-class-in-java/"),
      g("/java/wildcards-in-java/"),
      g("/java/bounded-types-generics-java/"),
      o("Oracle Java Tutorials - Why Use Generics?", `${OT}/java/generics/why.html`),
    ]),
    t("collections-overview", "Collections Framework", "Collections Framework overview", "I", 2, 40, ["java.generics"], "/java/java-collection-tutorial/", [
      g("/java/collection-interface-in-java-with-examples/"),
      g("/java/list-interface-java-examples/"),
      g("/java/set-in-java/"),
      g("/java/map-interface-in-java/"),
    ]),
    t("arraylist", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "ArrayList", "I", 2, 30, ["java.collections-overview"], "/java/arraylist-in-java/"),
    t("linkedlist", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "LinkedList", "I", 2, 30, ["java.arraylist"], "/java/linked-list-in-java/"),
    t("hashset", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "HashSet", "I", 2, 30, ["java.collections-overview"], "/java/hashset-in-java/"),
    t("treeset", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "TreeSet", "I", 2, 30, ["java.hashset"], "/java/treeset-in-java-with-examples/"),
    t("hashmap", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "HashMap", "I", 2, 40, ["java.collections-overview"], "/java/java-util-hashmap-in-java-with-examples/"),
    t("treemap", "ArrayList, LinkedList, HashSet, TreeSet, HashMap and TreeMap", "TreeMap", "I", 2, 30, ["java.hashmap"], "/java/treemap-in-java/"),
    t("comparable", "Comparable, Comparator and iterators", "Comparable", "I", 2, 25, ["java.interfaces", "java.collections-overview"], "/java/comparable-interface-in-java-with-examples/"),
    t("comparator", "Comparable, Comparator and iterators", "Comparator", "I", 2, 30, ["java.comparable"], "/java/java-comparator-interface/"),
    t("iterators", "Comparable, Comparator and iterators", "Iterators", "I", 2, 25, ["java.collections-overview"], "/java/iterators-in-java/"),
    t("collections-class", "Collections Framework", "The Collections utility class", "I", 2, 25, ["java.comparator"], "/java/collections-class-in-java/"),
    t("string-pool", "Strings and StringBuilder", "String pool and immutability", "I", 2, 25, ["java.strings"], "/java/string-constant-pool-in-java/"),
    t("nested-classes", "Classes, objects and constructors", "Nested and inner classes", "I", 2, 25, ["java.classes-objects"], "/java/nested-classes-java/"),
    t("enums", "Classes, objects and constructors", "Enums", "I", 2, 25, ["java.classes-objects"], "/java/enum-in-java/"),

    // ── Phase 3 · Java problem solving ─────────────────────────────────────────
    t("lambda", "Lambda expressions and functional interfaces", "Lambda expressions", "I", 3, 35, ["java.interfaces", "java.generics"], "/java/lambda-expressions-java-8/", [
      g("/java/java-method-references/"),
    ]),
    t("functional-interfaces", "Lambda expressions and functional interfaces", "Functional interfaces", "I", 3, 30, ["java.lambda"], "/java/java-functional-interfaces/", [
      g("/java/java-8-predicate-with-examples/"),
    ]),
    t("streams", "Stream API and Optional", "Stream API", "I", 3, 40, ["java.functional-interfaces", "java.collections-overview"], "/java/stream-in-java/", [
      g("/java/java-8-stream-tutorial/"),
      g("/java/java-collectors/"),
    ]),
    t("optional", "Stream API and Optional", "Optional", "I", 3, 25, ["java.streams"], "/java/java-8-optional-class/"),
    t("file-handling", "File handling and NIO", "File handling (java.io)", "I", 3, 35, ["java.exceptions"], "/java/file-handling-in-java/", [
      o("Oracle Java Tutorials - Basic I/O", `${OT}/essential/io/`),
    ]),
    t("nio", "File handling and NIO", "NIO.2 file I/O", "I", 3, 30, ["java.file-handling"], null, [
      o("Oracle Java Tutorials - Basic I/O (File I/O featuring NIO.2)", `${OT}/essential/io/`),
    ]),
    t("date-time", "Annotations, date/time API and regular expressions", "Date and time API", "I", 3, 30, ["java.classes-objects"], "/java/new-date-time-api-java8/", [
      g("/java/java-time-localdate-class-in-java/"),
    ]),
    t("regex", "Annotations, date/time API and regular expressions", "Regular expressions", "I", 3, 30, ["java.strings"], "/java/regular-expressions-in-java/", [
      o("Oracle Java Tutorials - Regular Expressions", `${OT}/essential/regex/intro.html`),
    ]),
    t("jdbc-intro", "JDBC and database connectivity", "JDBC overview", "I", 3, 30, ["java.exceptions"], "/java/introduction-to-jdbc/", [
      g("/java/jdbc-tutorial/"),
    ]),
    t("jdbc-connection", "JDBC and database connectivity", "Connecting and running statements", "I", 3, 35, ["java.jdbc-intro"], "/java/establishing-jdbc-connection-in-java/", [
      g("/java/types-of-statements-in-jdbc/"),
    ]),
    t("coding-practice", "Java coding interview questions", "Java coding practice problems", "I", 3, 45, ["java.collections-overview", "java.strings"], "/java/java-coding-practice-problems-1/", [], "Practice"),

    // ── Phase 4 · Concurrency and JVM ──────────────────────────────────────────
    t("multithreading", "Multithreading and synchronization", "Multithreading basics", "A", 4, 40, ["java.exceptions", "java.interfaces"], "/java/multithreading-in-java/", [
      g("/java/runnable-interface-in-java/"),
      o("Oracle Java Tutorials - Concurrency", `${OT}/essential/concurrency/`),
    ]),
    t("thread-lifecycle", "Multithreading and synchronization", "Thread lifecycle", "I", 4, 30, ["java.multithreading"], "/java/lifecycle-and-states-of-a-thread-in-java/"),
    t("synchronization", "Multithreading and synchronization", "Synchronization", "A", 4, 40, ["java.thread-lifecycle"], "/java/synchronization-in-java/", [
      g("/java/thread-safety-and-how-to-achieve-it-in-java/"),
    ]),
    t("inter-thread", "Multithreading and synchronization", "wait, notify and inter-thread communication", "A", 4, 35, ["java.synchronization"], "/java/inter-thread-communication-java/"),
    t("deadlock", "Multithreading and synchronization", "Deadlock", "A", 4, 30, ["java.synchronization"], "/java/deadlock-in-java-multithreading/"),
    t("volatile", "Multithreading and synchronization", "volatile keyword", "A", 4, 25, ["java.synchronization"], "/java/volatile-keyword-in-java/", [
      g("/java/atomic-variables-in-java-with-examples/"),
    ]),
    t("executor-service", "ExecutorService and concurrency utilities", "ExecutorService", "A", 4, 40, ["java.synchronization"], "/java/java-util-concurrent-executorservice-interface-with-examples/", [
      g("/java/thread-pools-java/"),
    ]),
    t("callable-future", "ExecutorService and concurrency utilities", "Callable and Future", "A", 4, 30, ["java.executor-service"], "/java/callable-future-java/", [
      g("/java/difference-between-callable-and-runnable-in-java/"),
    ]),
    t("concurrency-utilities", "ExecutorService and concurrency utilities", "java.util.concurrent utilities", "A", 4, 35, ["java.executor-service"], "/java/java-util-concurrent-package/", [
      g("/java/concurrenthashmap-in-java/"),
    ]),
    t("jvm-memory", "JVM memory and garbage collection", "JVM memory areas", "A", 4, 35, ["java.jvm-architecture"], "/java/java-memory-management/", [
      g("/java/java-stack-vs-heap-memory-allocation/"),
    ]),
    t("garbage-collection", "JVM memory and garbage collection", "Garbage collection", "A", 4, 35, ["java.jvm-memory"], "/java/garbage-collection-in-java/", [
      g("/java/types-of-jvm-garbage-collectors-in-java-with-implementation-details/"),
    ]),
    t("class-loading", "Class loading and reflection", "Class loading", "A", 4, 30, ["java.jvm-architecture"], "/java/classloader-in-java/"),
    t("reflection", "Class loading and reflection", "Reflection", "A", 4, 30, ["java.class-loading"], "/java/reflection-in-java/"),
    t("annotations", "Annotations, date/time API and regular expressions", "Annotations", "A", 4, 30, ["java.reflection"], "/java/annotations-in-java/", [
      g("/java/how-to-create-your-own-annotations-in-java/"),
    ]),
    t("junit", "Unit testing", "JUnit tests", "I", 4, 35, ["java.exceptions", "java.annotations"], "/software-testing/introduction-to-junit-5/", [
      g("/advance-java/junit-executing-tests-with-maven-build/"),
      g("/java/how-to-write-test-cases-in-java-application-using-mockito-and-junit/"),
    ]),

    // ── Phase 5 · Interview preparation ────────────────────────────────────────
    t("interview-questions", "Java coding interview questions", "Core Java interview questions", "I", 5, 45, ["java.collections-overview", "java.multithreading"], "/java/java-interview-questions/", [], "Interview"),
    t("exercises", "Java coding interview questions", "Java exercises", "I", 5, 45, ["java.coding-practice"], "/java/java-exercises/", [], "Practice"),

    // ── Added 2026-10-29 (appended so existing topic order and ids stay unchanged) ──
    t("queue", "Collections Framework", "Queue, Deque and PriorityQueue", "I", 2, 35, ["java.collections-overview"], "/java/queue-interface-java/", [
      g("/java/deque-interface-java-example/"),
      g("/java/arraydeque-in-java/"),
      g("/java/priority-queue-in-java/"),
    ]),
  ],
);
