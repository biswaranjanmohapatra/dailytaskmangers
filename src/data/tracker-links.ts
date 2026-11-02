/**
 * Topic-level GeeksforGeeks links for the Java tracker checklist (`SUBJECT_TOPICS.java`).
 *
 * Every URL here must be a page recorded in the verification ledger (verified-links.ts), or the
 * Java landing page for a topic with no suitable GeeksforGeeks page. tests/tracker-links.test.ts
 * enforces this, so an unverified link cannot be added by accident.
 *
 * Keys are the exact checklist names. Matching by name keeps the tracker's saved progress
 * (ids and statuses) untouched.
 */
export const JAVA_LANDING = "https://www.geeksforgeeks.org/java/java-tutorial/";

const GFG = "https://www.geeksforgeeks.org";

export const JAVA_TRACKER_LINKS: Readonly<Record<string, string>> = {
  "Introduction to Java and JVM architecture": `${GFG}/java/how-jvm-works-jvm-architecture/`,
  "JDK, JRE and JVM differences": `${GFG}/java/differences-jdk-jre-jvm/`,
  "Data types and variables": `${GFG}/java/java-data-types/`,
  "Operators and expressions": `${GFG}/java/operators-in-java/`,
  "Control flow: if-else, switch": `${GFG}/java/decision-making-javaif-else-switch-break-continue-jump/`,
  "Loops: for, while, do-while": `${GFG}/java/loops-in-java/`,
  "Arrays (1D and multi-dimensional)": `${GFG}/java/arrays-in-java/`,
  "Strings and StringBuilder": `${GFG}/java/strings-in-java/`,
  "Object-oriented basics: classes and objects": `${GFG}/java/classes-objects-java/`,
  "Constructors and constructor overloading": `${GFG}/java/constructors-in-java/`,
  Inheritance: `${GFG}/java/inheritance-in-java/`,
  "Polymorphism (overloading vs overriding)": `${GFG}/java/polymorphism-in-java/`,
  "Abstraction (abstract classes)": `${GFG}/java/abstraction-in-java-2/`,
  "Encapsulation and access modifiers": `${GFG}/java/encapsulation-in-java/`,
  "Interfaces and default methods": `${GFG}/java/interfaces-in-java/`,
  "Static keyword and static blocks": `${GFG}/java/static-method-in-java-with-examples/`,
  "Final keyword (variables, methods, classes)": `${GFG}/java/final-keyword-in-java/`,
  "Packages and imports": `${GFG}/java/packages-in-java/`,
  "Exception handling: try-catch-finally": `${GFG}/java/exceptions-in-java/`,
  "Custom exceptions": `${GFG}/java/user-defined-custom-exception-in-java/`,
  "Checked vs unchecked exceptions": `${GFG}/java/java-checked-vs-unchecked-exceptions/`,
  "Collections framework overview": `${GFG}/java/java-collection-tutorial/`,
  "List, Set, Map implementations": `${GFG}/java/list-interface-java-examples/`,
  "ArrayList vs LinkedList": `${GFG}/java/arraylist-in-java/`,
  "HashMap internals and hashing": `${GFG}/java/java-util-hashmap-in-java-with-examples/`,
  "TreeMap and TreeSet": `${GFG}/java/treemap-in-java/`,
  "Iterator and ListIterator": `${GFG}/java/iterators-in-java/`,
  Generics: `${GFG}/java/generics-in-java/`,
  "Autoboxing and unboxing": `${GFG}/java/wrapper-classes-java/`,
  "equals() and hashCode() contract": JAVA_LANDING,
  "Comparable vs Comparator": `${GFG}/java/comparable-interface-in-java-with-examples/`,
  "Multithreading basics": `${GFG}/java/multithreading-in-java/`,
  "Thread lifecycle and synchronization": `${GFG}/java/lifecycle-and-states-of-a-thread-in-java/`,
  "wait, notify, notifyAll": `${GFG}/java/inter-thread-communication-java/`,
  "Executor framework": `${GFG}/java/java-util-concurrent-executorservice-interface-with-examples/`,
  "Concurrent collections": `${GFG}/java/concurrenthashmap-in-java/`,
  "Java Memory Model": `${GFG}/java/java-memory-management/`,
  "Garbage collection basics": `${GFG}/java/garbage-collection-in-java/`,
  "String pool and immutability": `${GFG}/java/string-constant-pool-in-java/`,
  "Lambda expressions": `${GFG}/java/lambda-expressions-java-8/`,
  "Functional interfaces": `${GFG}/java/java-functional-interfaces/`,
  "Streams API": `${GFG}/java/stream-in-java/`,
  "Optional class": `${GFG}/java/java-8-optional-class/`,
  "Java 8+ features overview": JAVA_LANDING,
  "File I/O and NIO": `${GFG}/java/file-handling-in-java/`,
  Serialization: JAVA_LANDING,
  "Reflection API basics": `${GFG}/java/reflection-in-java/`,
  Annotations: `${GFG}/java/annotations-in-java/`,
  "Design patterns in Java (Singleton, Factory, Builder)": JAVA_LANDING,
  "JVM tuning and performance basics": JAVA_LANDING,
  "Unit testing with JUnit": `${GFG}/software-testing/introduction-to-junit-5/`,
};
