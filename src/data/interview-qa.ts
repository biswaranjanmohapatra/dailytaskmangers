/**
 * Interview question bank for the Java and Spring Boot pages. Answers are short, written for
 * revision rather than copied from any source. Grouped by section, in study order.
 */

/** A question with a short answer and, where it helps, a small example. */
export type InterviewQA = { section: string; q: string; a: string; example?: string };

export const JAVA_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is the difference between JDK, JRE and JVM?",
    a: "The JVM runs bytecode. The JRE is the JVM plus the standard libraries needed to run programs. The JDK is the JRE plus development tools such as the compiler (javac).",
  },
  {
    section: "Basics",
    q: "Is Java platform independent? Why?",
    a: "Yes. javac compiles source code to bytecode, which runs on any machine that has a JVM for that platform. The code is written once and runs anywhere the JVM exists.",
  },
  {
    section: "Basics",
    q: "What are the main features of Java?",
    a: "Object-oriented, platform independent, robust (strong typing, exception handling, garbage collection), secure, multithreaded, and with a large standard library.",
  },
  {
    section: "Basics",
    q: "What is the difference between == and equals()?",
    a: "== compares references (whether two variables point to the same object) for objects, and values for primitives. equals() compares content, if the class overrides it. String.equals compares characters.",
  },
  {
    section: "Basics",
    q: "Why are Strings immutable in Java?",
    a: "Immutability makes strings safe to share, thread-safe, and suitable as hash keys, and it allows the string constant pool to reuse literals.",
  },
  {
    section: "Basics",
    q: "What is the difference between String, StringBuilder and StringBuffer?",
    a: "String is immutable. StringBuilder is mutable and not thread-safe, so it is faster. StringBuffer is mutable and synchronized (thread-safe), so it is slower.",
  },
  {
    section: "Basics",
    q: "What is the String constant pool?",
    a: 'A special area of the heap where string literals are stored once and reused. new String("x") creates a separate object outside the pool unless intern() is called.',
  },
  {
    section: "Basics",
    q: "What are primitive data types in Java?",
    a: "byte, short, int, long (integers), float and double (decimals), char (a single Unicode character) and boolean.",
  },
  {
    section: "Basics",
    q: "What is type casting? Explain implicit and explicit.",
    a: "Implicit (widening) conversion happens automatically from a smaller to a larger type. Explicit (narrowing) casting, such as (int) 3.9, must be written by the programmer and can lose data.",
  },
  {
    section: "Basics",
    q: "What is the difference between break and continue?",
    a: "break exits the whole loop or switch. continue skips the rest of the current iteration and moves to the next one.",
  },
  {
    section: "Basics",
    q: "What is autoboxing and unboxing?",
    a: "Autoboxing automatically converts a primitive to its wrapper object (int to Integer). Unboxing does the reverse. Be careful: unboxing null throws NullPointerException.",
  },
  {
    section: "Basics",
    q: "What is the difference between a constant and a final variable?",
    a: "A final variable can be assigned only once. In Java, a constant is usually a static final field, which is shared and fixed for the class.",
  },
  {
    section: "OOP",
    q: "What are the four pillars of OOP?",
    a: "Encapsulation (hiding data behind methods), inheritance (reusing a parent class), polymorphism (one interface, many forms) and abstraction (showing only essential details).",
  },
  {
    section: "OOP",
    q: "What is the difference between method overloading and overriding?",
    a: "Overloading: same method name with different parameters, in the same class, resolved at compile time. Overriding: a subclass gives a new implementation of a parent method with the same signature, resolved at run time.",
  },
  {
    section: "OOP",
    q: "Can we override a static method?",
    a: "No. A static method is bound to the class, not the object, so a subclass can only hide it. Hiding is resolved by the reference type, not the object.",
  },
  {
    section: "OOP",
    q: "What is the difference between abstract class and interface?",
    a: "An abstract class can have state, constructors and concrete methods, and a class extends only one. An interface defines a contract; a class can implement many. Since Java 8, interfaces can have default and static methods.",
  },
  {
    section: "OOP",
    q: "Can an interface have a constructor?",
    a: "No. Interfaces cannot be instantiated, so they have no constructors. Their fields are always public static final.",
  },
  {
    section: "OOP",
    q: "What is encapsulation and how is it achieved?",
    a: "Keeping fields private and exposing them through getters and setters, so the class controls how its data changes.",
  },
  {
    section: "OOP",
    q: "What are access modifiers in Java?",
    a: "private (same class only), default/package-private (same package), protected (package plus subclasses) and public (everywhere).",
  },
  {
    section: "OOP",
    q: "What is the use of the this and super keywords?",
    a: "this refers to the current object (to resolve field shadowing or call another constructor). super refers to the parent class (to call its constructor or overridden methods).",
  },
  {
    section: "OOP",
    q: "What is constructor chaining?",
    a: "A constructor calling another constructor of the same class with this(...), or the parent constructor with super(...). A super or this call must be the first statement.",
  },
  {
    section: "OOP",
    q: "Can a constructor be private? Why would you do that?",
    a: "Yes. It stops other classes creating objects directly, which is used in the Singleton pattern and in utility classes.",
  },
  {
    section: "OOP",
    q: "What is the difference between a static nested class and an inner class?",
    a: "A static nested class does not need an enclosing instance. A non-static inner class belongs to an enclosing object and can use its instance members.",
  },
  {
    section: "OOP",
    q: "What is an anonymous class?",
    a: "A class without a name, declared and instantiated in one expression, usually to implement an interface or extend a class once.",
  },
  {
    section: "Keywords",
    q: "What does the final keyword do on a variable, a method and a class?",
    a: "Final variable: assigned once. Final method: cannot be overridden. Final class: cannot be extended (for example String).",
  },
  {
    section: "Keywords",
    q: "What is a static block and when does it run?",
    a: "A block marked static runs once, when the class is loaded, before any object is created. It is used to initialise static fields.",
  },
  {
    section: "Keywords",
    q: "What is the transient keyword?",
    a: "It marks a field that should not be saved during serialization. Its value is reset to the default when the object is read back.",
  },
  {
    section: "Keywords",
    q: "What is the volatile keyword?",
    a: "It guarantees that reads and writes of a variable go to main memory and are visible to all threads. It does not make compound operations such as count++ atomic.",
  },
  {
    section: "Keywords",
    q: "What is the difference between final, finally and finalize?",
    a: "final is a modifier. finally is a block that always runs after try/catch. finalize is a method the garbage collector may call before reclaiming an object; it is deprecated and should not be relied on.",
  },
  {
    section: "Collections",
    q: "What is the difference between an array and an ArrayList?",
    a: "An array has a fixed size and can hold primitives. An ArrayList grows automatically and holds objects only (primitives are boxed).",
  },
  {
    section: "Collections",
    q: "What is the difference between ArrayList and LinkedList?",
    a: "ArrayList uses an array: fast random access, slow insert or delete in the middle. LinkedList uses nodes: fast insert or delete with an iterator, slow random access.",
  },
  {
    section: "Collections",
    q: "How does HashMap work internally?",
    a: "It stores entries in buckets chosen by the key's hashCode. Collisions are chained in a bucket, and since Java 8 a long chain becomes a balanced tree. Lookups use hashCode and then equals.",
  },
  {
    section: "Collections",
    q: "What is the difference between HashMap and Hashtable?",
    a: "HashMap is not synchronized and allows one null key and many null values. Hashtable is synchronized (slower) and allows no nulls.",
  },
  {
    section: "Collections",
    q: "What is the difference between HashMap and ConcurrentHashMap?",
    a: "ConcurrentHashMap is designed for many threads: it locks only part of the map (or uses lock-free operations) instead of the whole map, and it does not allow null keys or values.",
  },
  {
    section: "Collections",
    q: "What is the difference between HashSet, LinkedHashSet and TreeSet?",
    a: "HashSet has no order. LinkedHashSet keeps insertion order. TreeSet keeps elements sorted (natural order or a Comparator).",
  },
  {
    section: "Collections",
    q: "Why should you override equals() and hashCode() together?",
    a: "Equal objects must return the same hash code, or hash-based collections such as HashMap and HashSet will fail to find them. Overriding only equals() breaks that contract.",
  },
  {
    section: "Collections",
    q: "What is the difference between Comparable and Comparator?",
    a: "Comparable is implemented by the class itself and defines one natural order (compareTo). Comparator is a separate object that defines any number of orders (compare).",
  },
  {
    section: "Collections",
    q: "What is the difference between fail-fast and fail-safe iterators?",
    a: "Fail-fast iterators (ArrayList, HashMap) throw ConcurrentModificationException if the collection changes during iteration. Fail-safe iterators (ConcurrentHashMap, CopyOnWriteArrayList) work on a copy or weakly consistent view.",
  },
  {
    section: "Collections",
    q: "What is the difference between Iterator and ListIterator?",
    a: "Iterator moves forward and can remove elements. ListIterator works on lists, moves both ways, and can add, set and read indexes.",
  },
  {
    section: "Collections",
    q: "What is the difference between Collection and Collections?",
    a: "Collection is the root interface of the collections framework. Collections is a utility class with static methods such as sort, reverse and unmodifiableList.",
  },
  {
    section: "Generics",
    q: "Why are generics used?",
    a: "They move type errors from run time to compile time and remove the need for casts when reading from collections.",
  },
  {
    section: "Generics",
    q: "What is type erasure?",
    a: "Generic type information is removed at compile time, so List<String> and List<Integer> are the same class at run time. This is why you cannot create new T() or use instanceof with a generic type.",
  },
  {
    section: "Generics",
    q: "What is the difference between ? extends T and ? super T?",
    a: "? extends T is an upper bound (read-only in practice, producer). ? super T is a lower bound (you can add T, consumer). This is the PECS rule: Producer Extends, Consumer Super.",
  },
  {
    section: "Exceptions",
    q: "What is the difference between checked and unchecked exceptions?",
    a: "Checked exceptions (such as IOException) must be caught or declared with throws. Unchecked exceptions extend RuntimeException (such as NullPointerException) and are not forced by the compiler.",
  },
  {
    section: "Exceptions",
    q: "What is the difference between throw and throws?",
    a: "throw raises an exception object inside a method. throws declares in the method signature which exceptions it may pass on.",
  },
  {
    section: "Exceptions",
    q: "Does finally always run?",
    a: "Almost always. It does not run if the JVM exits (System.exit) or the thread is killed. If the try block returns, finally still runs before the method returns.",
  },
  {
    section: "Exceptions",
    q: "How do you create a custom exception?",
    a: "Extend Exception for a checked exception or RuntimeException for an unchecked one, then add constructors that pass the message up to the parent.",
  },
  {
    section: "Exceptions",
    q: "What is try-with-resources?",
    a: "A try statement that opens resources in brackets; they are closed automatically at the end, even if an exception occurs. The resource must implement AutoCloseable.",
  },
  {
    section: "Multithreading",
    q: "What is the difference between a process and a thread?",
    a: "A process has its own memory space. Threads inside a process share its memory, which makes them lighter to create but needs synchronization.",
  },
  {
    section: "Multithreading",
    q: "What are the ways to create a thread in Java?",
    a: "Extend Thread, implement Runnable, or implement Callable (which returns a value and can throw checked exceptions) and submit it to an executor.",
  },
  {
    section: "Multithreading",
    q: "What is the difference between start() and run()?",
    a: "start() creates a new thread and calls run() on it. Calling run() directly just runs the code on the current thread.",
  },
  {
    section: "Multithreading",
    q: "What is the difference between wait() and sleep()?",
    a: "wait() releases the object's lock and must be called inside a synchronized block. sleep() pauses the thread but keeps any locks it holds.",
  },
  {
    section: "Multithreading",
    q: "What is a deadlock? How can you avoid it?",
    a: "Two or more threads wait forever for locks held by each other. Avoid it by locking in a fixed order, using timeouts with tryLock, or keeping lock scopes small.",
  },
  {
    section: "Multithreading",
    q: "What is the difference between synchronized and a Lock?",
    a: "synchronized is simple and automatically released. ReentrantLock offers tryLock, timeouts, interruptible waits and fairness, but must be released in a finally block.",
  },
  {
    section: "Multithreading",
    q: "What is an ExecutorService?",
    a: "A framework for managing a pool of threads and submitting tasks, so you do not create a new thread for every task.",
  },
  {
    section: "Java 8+",
    q: "What is a lambda expression?",
    a: "A short way to write an implementation of a functional interface (an interface with one abstract method), such as (a, b) -> a + b.",
  },
  {
    section: "Java 8+",
    q: "What is a functional interface?",
    a: "An interface with exactly one abstract method. It can be annotated with @FunctionalInterface so the compiler checks it.",
  },
  {
    section: "Java 8+",
    q: "What is the difference between map and flatMap in streams?",
    a: "map transforms each element into one new element. flatMap transforms each element into a stream and flattens the results into one stream.",
  },
  {
    section: "Java 8+",
    q: "What is the difference between intermediate and terminal stream operations?",
    a: "Intermediate operations (filter, map) return a stream and are lazy. Terminal operations (collect, forEach, count) produce a result and start the processing.",
  },
  {
    section: "Java 8+",
    q: "What is Optional and why use it?",
    a: "A container that may or may not hold a value. It makes missing values explicit and avoids many NullPointerExceptions when used with map, orElse and ifPresent.",
  },
  {
    section: "Memory and JVM",
    q: "What are the main memory areas of the JVM?",
    a: "The heap (objects, shared by threads, garbage collected), the stack (method calls and local variables, per thread), the metaspace (class metadata) and the program counter and native stack.",
  },
  {
    section: "Memory and JVM",
    q: "What is garbage collection?",
    a: "The JVM automatically frees memory of objects that are no longer reachable from any live reference. The programmer does not free memory manually.",
  },
  {
    section: "Memory and JVM",
    q: "Can you force garbage collection?",
    a: "No. System.gc() is only a request; the JVM may ignore it.",
  },
  {
    section: "Memory and JVM",
    q: "What is a memory leak in Java?",
    a: "Objects that are no longer needed but still referenced, so the garbage collector cannot free them. A common example is a static collection that keeps growing.",
  },
  {
    section: "Memory and JVM",
    q: "What is the difference between stack and heap memory?",
    a: "The stack stores method frames and local primitive values, is per thread, and is released when the method returns. The heap stores objects, is shared, and is cleaned by the garbage collector.",
  },
  {
    section: "Memory and JVM",
    q: "What is the difference between pass by value and pass by reference in Java?",
    a: "Java always passes by value. For objects, the value copied is the reference, so a method can change the object's contents but cannot make the caller's variable point elsewhere.",
  },
  {
    section: "Memory and JVM",
    q: "What is reflection?",
    a: "The ability of a program to inspect and use classes, fields and methods at run time. It is powerful but slower and bypasses compile-time checks.",
  },
  {
    section: "Memory and JVM",
    q: "What is a classloader?",
    a: "A part of the JVM that loads class files into memory when they are first needed. Java uses a hierarchy of class loaders: bootstrap, platform and application.",
  },
  {
    section: "Design and practice",
    q: "What is the Singleton pattern? How do you write a thread-safe one?",
    a: "A class with only one instance. A thread-safe way is a private constructor with an enum singleton or a static holder class; double-checked locking with a volatile field also works.",
  },
  {
    section: "Design and practice",
    q: "What is the Factory pattern?",
    a: "A method or class that creates objects without the caller choosing the exact class, so you can change the type created in one place.",
  },
  {
    section: "Design and practice",
    q: "What is the Builder pattern?",
    a: "Builds a complex object step by step with readable setter-style methods, usually ending in build(). It avoids constructors with many parameters.",
  },
  {
    section: "Design and practice",
    q: "What is the difference between shallow copy and deep copy?",
    a: "A shallow copy copies the object but shares any objects it refers to. A deep copy also copies those referenced objects.",
  },
  {
    section: "Design and practice",
    q: "What is the difference between the Java 8 Date API and the old java.util.Date?",
    a: "java.util.Date and Calendar are mutable and error prone. The java.time classes (LocalDate, LocalDateTime, Instant) are immutable and thread-safe.",
  },
  {
    section: "Design and practice",
    q: "What is JUnit?",
    a: "A testing framework for Java. Tests are methods annotated with @Test; @BeforeEach and @AfterEach run setup and cleanup around each one.",
  },
  {
    section: "Design and practice",
    q: "What is the difference between unit testing and integration testing?",
    a: "A unit test checks one class or method in isolation, often with mocks. An integration test checks how several parts work together, such as a service with a real database.",
  },
];

export const SPRING_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is Spring Boot?",
    a: "An extension of the Spring framework that sets up a working application with sensible defaults, embedded servers and auto-configuration, so you can start with little XML or boilerplate.",
  },
  {
    section: "Basics",
    q: "What is the difference between Spring and Spring Boot?",
    a: "Spring is the core framework, which needs explicit configuration. Spring Boot builds on it with auto-configuration, starters, an embedded server and production features.",
  },
  {
    section: "Basics",
    q: "What is a Spring Boot starter?",
    a: "A set of dependencies grouped for one purpose, such as spring-boot-starter-web for REST apps or spring-boot-starter-data-jpa for databases. It pulls in compatible libraries.",
  },
  {
    section: "Basics",
    q: "What does @SpringBootApplication do?",
    a: "It combines @Configuration, @EnableAutoConfiguration and @ComponentScan on the main class. It starts auto-configuration and scans the package for components.",
  },
  {
    section: "Basics",
    q: "What is auto-configuration?",
    a: "Spring Boot reads the libraries on the classpath and configures beans automatically, for example a DataSource when a database driver is present. You can override any of them.",
  },
  {
    section: "Basics",
    q: "What is an embedded server? Why does Spring Boot use one?",
    a: "A web server such as Tomcat packaged inside the application, so the app runs as a standalone jar with java -jar, without deploying a separate server.",
  },
  {
    section: "Basics",
    q: "Where does Spring Boot read configuration from?",
    a: "application.properties or application.yml, environment variables, command-line arguments and profile-specific files. Later sources override earlier ones.",
  },
  {
    section: "Basics",
    q: "What is Spring Initializr?",
    a: "A web tool (and IDE option) that generates a Spring Boot project with the chosen dependencies, build tool and Java version.",
  },
  {
    section: "Basics",
    q: "What is the difference between a jar and a war in Spring Boot?",
    a: "A Spring Boot jar includes an embedded server and runs on its own. A war is deployed to an external servlet container such as Tomcat.",
  },
  {
    section: "Basics",
    q: "What is Spring Boot DevTools?",
    a: "A module that restarts the app when classes change, enables LiveReload and sets development-friendly defaults. It is disabled in production builds.",
  },
  {
    section: "Core",
    q: "What is Inversion of Control (IoC)?",
    a: "The framework creates and manages objects and wires them together, instead of your code creating them with new.",
  },
  {
    section: "Core",
    q: "What is dependency injection? Which types are there?",
    a: "Giving an object the dependencies it needs from outside. The types are constructor injection (recommended), setter injection and field injection.",
  },
  {
    section: "Core",
    q: "Why is constructor injection preferred?",
    a: "Dependencies are final and required, the object is never left half-built, and the class is easier to test without Spring.",
  },
  {
    section: "Core",
    q: "What is a bean?",
    a: "An object created and managed by the Spring IoC container.",
  },
  {
    section: "Core",
    q: "What are the bean scopes?",
    a: "singleton (the default: one instance per container), prototype (a new instance each time it is requested), request, session and application (web scopes).",
  },
  {
    section: "Core",
    q: "What is the difference between @Component, @Service, @Repository and @Controller?",
    a: "All register a bean. @Service marks business logic, @Repository marks data access (and translates database exceptions), @Controller marks web handlers. @Component is the general form.",
  },
  {
    section: "Core",
    q: "What is @Autowired?",
    a: "A marker that asks Spring to inject a matching bean. Constructor injection often no longer needs it, because a single constructor is autowired automatically.",
  },
  {
    section: "Core",
    q: "What is the difference between @Qualifier and @Primary?",
    a: "@Primary marks the default bean when several of the same type exist. @Qualifier chooses a specific bean by name when you need a non-default one.",
  },
  {
    section: "Core",
    q: "What is @Value used for?",
    a: 'It injects a property or expression into a field or constructor parameter, for example @Value("${app.name}").',
  },
  {
    section: "Core",
    q: "What is the difference between BeanFactory and ApplicationContext?",
    a: "BeanFactory is the basic container. ApplicationContext adds events, message sources, easier resource loading and eager singleton creation, and is what Spring Boot uses.",
  },
  {
    section: "Core",
    q: "What is @ComponentScan?",
    a: "It tells Spring which packages to search for annotated components. @SpringBootApplication already includes it for the main class's package and sub-packages.",
  },
  {
    section: "Core",
    q: "What is @Configuration and @Bean?",
    a: "@Configuration marks a class that defines beans. @Bean marks a method whose return value is registered as a bean.",
  },
  {
    section: "Core",
    q: "What is the bean lifecycle?",
    a: "The bean is created, its dependencies are injected, @PostConstruct (or init method) runs, the bean is used, then @PreDestroy (or destroy method) runs when the container closes.",
  },
  {
    section: "Core",
    q: "What is a circular dependency and how is it fixed?",
    a: "Two beans need each other through constructor injection, so Spring cannot create either. Fix it by redesigning, using setter injection, or @Lazy on one dependency.",
  },
  {
    section: "Core",
    q: "What is AOP?",
    a: "Aspect-oriented programming separates cross-cutting concerns, such as logging, security and transactions, into aspects that run around method calls. Spring uses proxies for it.",
  },
  {
    section: "Core",
    q: "What is the difference between @Transactional's propagation REQUIRED and REQUIRES_NEW?",
    a: "REQUIRED joins the current transaction if one exists, otherwise starts one. REQUIRES_NEW always starts a new transaction and suspends the current one.",
  },
  {
    section: "Web",
    q: "What is the difference between @Controller and @RestController?",
    a: "@Controller returns view names by default. @RestController combines @Controller and @ResponseBody, so return values are written directly as JSON or text.",
  },
  {
    section: "Web",
    q: "What is @RequestMapping and its shortcuts?",
    a: "It maps URLs and HTTP methods to a handler. Shortcuts are @GetMapping, @PostMapping, @PutMapping, @PatchMapping and @DeleteMapping.",
  },
  {
    section: "Web",
    q: "What is the difference between @PathVariable and @RequestParam?",
    a: "@PathVariable reads a value from the URL path (/users/5). @RequestParam reads a query parameter (/users?id=5).",
  },
  {
    section: "Web",
    q: "What is @RequestBody?",
    a: "It converts the request's JSON body into a Java object using a message converter such as Jackson.",
  },
  {
    section: "Web",
    q: "What is @ResponseStatus and ResponseEntity?",
    a: "@ResponseStatus sets a fixed status for a handler or exception. ResponseEntity lets you set the status, headers and body together at run time.",
  },
  {
    section: "Web",
    q: "How do you handle exceptions globally?",
    a: "Create a class annotated with @RestControllerAdvice and methods annotated with @ExceptionHandler to return a consistent error response.",
  },
  {
    section: "Web",
    q: "What is the difference between PUT and PATCH?",
    a: "PUT replaces the whole resource. PATCH changes only the fields sent.",
  },
  {
    section: "Web",
    q: "What is Jackson?",
    a: "The JSON library Spring Boot uses to convert Java objects to JSON and back. Annotations such as @JsonProperty and @JsonIgnore control the mapping.",
  },
  {
    section: "Web",
    q: "What is REST?",
    a: "An architectural style using HTTP methods on resources identified by URLs, with stateless requests and standard status codes.",
  },
  {
    section: "Web",
    q: "What is the difference between REST and SOAP?",
    a: "REST uses plain HTTP, usually JSON, and is lightweight. SOAP uses XML envelopes and has a strict contract with WSDL.",
  },
  {
    section: "Data",
    q: "What is Spring Data JPA?",
    a: "A layer over JPA that generates repository implementations from interfaces, so common queries need no code.",
  },
  {
    section: "Data",
    q: "What is the difference between CrudRepository and JpaRepository?",
    a: "CrudRepository has basic create, read, update and delete methods. JpaRepository extends it with paging, sorting and batch operations.",
  },
  {
    section: "Data",
    q: "What is @Entity and @Id?",
    a: "@Entity marks a class mapped to a database table. @Id marks its primary key field.",
  },
  {
    section: "Data",
    q: "What is the difference between JPA and Hibernate?",
    a: "JPA is the specification. Hibernate is the most common implementation of it.",
  },
  {
    section: "Data",
    q: "What is the N+1 query problem?",
    a: "Loading a list of parents then one extra query per parent for a related collection. Fix it with a join fetch or an entity graph.",
  },
  {
    section: "Data",
    q: "What is the difference between FetchType.LAZY and EAGER?",
    a: "LAZY loads related data only when it is accessed. EAGER loads it together with the parent. LAZY is usually better for performance.",
  },
  {
    section: "Data",
    q: "What does spring.jpa.hibernate.ddl-auto do?",
    a: "It controls how the schema is created: none, validate, update, create or create-drop. Use validate or none in production.",
  },
  {
    section: "Data",
    q: "What is the difference between a MongoRepository and a JpaRepository?",
    a: "MongoRepository stores documents in MongoDB without a fixed schema. JpaRepository maps entities to relational tables.",
  },
  {
    section: "Testing and production",
    q: "How do you test a Spring Boot application?",
    a: "Unit tests with JUnit and Mockito, slice tests such as @WebMvcTest and @DataJpaTest, and full tests with @SpringBootTest.",
  },
  {
    section: "Testing and production",
    q: "What is Spring Boot Actuator?",
    a: "A module that exposes operational endpoints such as /health, /metrics and /info so you can monitor the app.",
  },
  {
    section: "Testing and production",
    q: "What are Spring profiles?",
    a: "Named sets of configuration, such as dev or prod, activated with spring.profiles.active. Use @Profile to register beans only in some profiles.",
  },
  {
    section: "Testing and production",
    q: "How do you enable caching?",
    a: "Add @EnableCaching and annotate methods with @Cacheable, @CachePut or @CacheEvict.",
  },
  {
    section: "Testing and production",
    q: "How do you schedule a task?",
    a: "Add @EnableScheduling and annotate a method with @Scheduled, using fixedRate, fixedDelay or a cron expression.",
  },
  {
    section: "Testing and production",
    q: "What is the difference between @Async and @Scheduled?",
    a: "@Async runs a method on another thread when it is called. @Scheduled runs a method on a timetable.",
  },
  {
    section: "Testing and production",
    q: "How does Spring Boot handle logging?",
    a: "It uses SLF4J with Logback by default. Levels are set in application.properties, for example logging.level.root=INFO.",
  },
  {
    section: "Testing and production",
    q: "What is the CommandLineRunner used for?",
    a: "It runs code once after the application context has started, such as seeding data.",
  },
  {
    section: "Messaging and cloud",
    q: "What is Apache Kafka and how does Spring Boot use it?",
    a: "Kafka is a distributed event streaming platform. Spring Kafka provides KafkaTemplate to send messages and @KafkaListener to receive them.",
  },
  {
    section: "Messaging and cloud",
    q: "What is a microservice?",
    a: "A small service that does one job, has its own data and is deployed independently, talking to other services over APIs or messages.",
  },
  {
    section: "Messaging and cloud",
    q: "What is Spring Cloud?",
    a: "A set of tools for distributed systems, such as service discovery, configuration servers, load balancing and circuit breakers.",
  },
  {
    section: "Messaging and cloud",
    q: "What is a circuit breaker?",
    a: "A pattern that stops calling a failing service for a while and returns a fallback, so one failure does not bring down the whole system.",
  },
];
