/**
 * Advanced Java topics for the "Java Advanced" tracker. Every URL is already recorded in the
 * verification ledger (verified-links.ts); tests/spring-boot.test.ts checks that.
 * Topics that are already in the core Java checklist are left out here on purpose.
 */

const GFG = "https://www.geeksforgeeks.org";
const u = (path: string) => `${GFG}${path}`;

/** [section, topic, GeeksforGeeks URL] in the order a learner should take them. */
export const JAVA_ADVANCED_ROWS: readonly [string, string, string][] = [
  ["Concurrency", "Callable and Future", u("/java/callable-future-java/")],
  [
    "Concurrency",
    "Callable vs Runnable",
    u("/java/difference-between-callable-and-runnable-in-java/"),
  ],
  ["Concurrency", "Runnable interface", u("/java/runnable-interface-in-java/")],
  ["Concurrency", "Thread pools", u("/java/thread-pools-java/")],
  [
    "Concurrency",
    "ExecutorService",
    u("/java/java-util-concurrent-executorservice-interface-with-examples/"),
  ],
  ["Concurrency", "java.util.concurrent package", u("/java/java-util-concurrent-package/")],
  ["Concurrency", "Synchronization", u("/java/synchronization-in-java/")],
  ["Concurrency", "volatile keyword", u("/java/volatile-keyword-in-java/")],
  ["Concurrency", "Atomic variables", u("/java/atomic-variables-in-java-with-examples/")],
  ["Concurrency", "Thread safety", u("/java/thread-safety-and-how-to-achieve-it-in-java/")],
  ["Concurrency", "Deadlock", u("/java/deadlock-in-java-multithreading/")],
  ["Concurrency", "ConcurrentHashMap", u("/java/concurrenthashmap-in-java/")],
  ["Memory and JVM", "Stack vs heap memory", u("/java/java-stack-vs-heap-memory-allocation/")],
  ["Memory and JVM", "Java memory management", u("/java/java-memory-management/")],
  [
    "Memory and JVM",
    "JVM garbage collectors",
    u("/java/types-of-jvm-garbage-collectors-in-java-with-implementation-details/"),
  ],
  ["Memory and JVM", "ClassLoader", u("/java/classloader-in-java/")],
  ["Memory and JVM", "Reflection", u("/java/reflection-in-java/")],
  [
    "Memory and JVM",
    "Creating your own annotations",
    u("/java/how-to-create-your-own-annotations-in-java/"),
  ],
  ["Language features", "Nested classes", u("/java/nested-classes-java/")],
  ["Language features", "Enums", u("/java/enum-in-java/")],
  ["Language features", "Generic classes", u("/java/generic-class-in-java/")],
  ["Language features", "Bounded type parameters", u("/java/bounded-types-generics-java/")],
  ["Language features", "Wildcards", u("/java/wildcards-in-java/")],
  ["Language features", "Method references", u("/java/java-method-references/")],
  ["Language features", "Predicate", u("/java/java-8-predicate-with-examples/")],
  ["Language features", "Collectors", u("/java/java-collectors/")],
  ["Language features", "Comparator interface", u("/java/java-comparator-interface/")],
  ["Language features", "Regular expressions", u("/java/regular-expressions-in-java/")],
  ["Dates and time", "Java 8 date-time API", u("/java/new-date-time-api-java8/")],
  ["Dates and time", "LocalDate", u("/java/java-time-localdate-class-in-java/")],
  [
    "Collections in depth",
    "Collection interface",
    u("/java/collection-interface-in-java-with-examples/"),
  ],
  ["Collections in depth", "List interface", u("/java/list-interface-java-examples/")],
  ["Collections in depth", "Set in Java", u("/java/set-in-java/")],
  ["Collections in depth", "Map interface", u("/java/map-interface-in-java/")],
  ["Collections in depth", "LinkedList", u("/java/linked-list-in-java/")],
  ["Collections in depth", "HashSet", u("/java/hashset-in-java/")],
  ["Collections in depth", "Iterators", u("/java/iterators-in-java/")],
  ["Collections in depth", "Queue interface", u("/java/queue-interface-java/")],
  ["Collections in depth", "Deque", u("/java/deque-interface-java-example/")],
  ["Collections in depth", "PriorityQueue", u("/java/priority-queue-in-java/")],
  ["Database and files", "Introduction to JDBC", u("/java/introduction-to-jdbc/")],
  [
    "Database and files",
    "Establishing a JDBC connection",
    u("/java/establishing-jdbc-connection-in-java/"),
  ],
  ["Database and files", "JDBC statements", u("/java/types-of-statements-in-jdbc/")],
  ["Database and files", "JDBC tutorial", u("/java/jdbc-tutorial/")],
  ["Database and files", "File handling", u("/java/file-handling-in-java/")],
  [
    "Testing and practice",
    "Unit tests with Mockito and JUnit",
    u("/java/how-to-write-test-cases-in-java-application-using-mockito-and-junit/"),
  ],
  [
    "Testing and practice",
    "Java coding practice problems",
    u("/java/java-coding-practice-problems-1/"),
  ],
  ["Testing and practice", "Java exercises", u("/java/java-exercises/")],
];
