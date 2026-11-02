/**
 * Spring Boot topics for the Spring Boot tracker. Each URL was fetched on VERIFIED_ON_SPRING and
 * returned the page title recorded in SPRING_VERIFIED. tests/spring-boot.test.ts checks that
 * every row points at a recorded page, so an unverified link cannot be added by accident.
 */

const GFG = "https://www.geeksforgeeks.org";

export const VERIFIED_ON_SPRING = "2026-11-02";

/** Final URL (after any GeeksforGeeks redirect) -> page title observed when fetched. */
export const SPRING_VERIFIED: Readonly<Record<string, string>> = {
  [`${GFG}/springboot/introduction-to-spring-boot/`]: "Introduction to Spring Boot",
  [`${GFG}/springboot/spring-boot-architecture/`]: "Spring Boot - Architecture",
  [`${GFG}/springboot/how-to-create-a-spring-boot-project-with-intellij-idea/`]:
    "How to Create a Spring Boot Project with IntelliJ IDEA?",
  [`${GFG}/springboot/spring-initializr/`]: "Spring Initializr",
  [`${GFG}/springboot/spring-boot-starters/`]: "Spring Boot - Starters",
  [`${GFG}/springboot/spring-boot-dependency-management/`]: "Spring Boot - Dependency Management",
  [`${GFG}/advance-java/spring-boot-springbootapplication-annotation/`]:
    "Spring Boot - @SpringBootApplication Annotation",
  [`${GFG}/java/what-is-command-line-runner-interface-in-spring-boot/`]:
    "What is Command Line Runner Interface in Spring Boot?",
  [`${GFG}/java/difference-between-spring-and-spring-boot/`]: "Spring vs Spring Boot",
  [`${GFG}/springboot/spring-boot-annotations/`]: "Spring Boot - Annotations",
  [`${GFG}/advance-java/spring-ioc-container/`]: "Spring - IoC Container",
  [`${GFG}/advance-java/spring-dependency-injection-with-example/`]:
    "Spring Dependency Injection with Example",
  [`${GFG}/springboot/beanfactory-vs-applicationcontext-in-spring/`]:
    "BeanFactory vs ApplicationContext in Spring",
  [`${GFG}/springboot/spring-componentscan-annotation-with-example/`]:
    "Spring @ComponentScan Annotation with Example",
  [`${GFG}/springboot/spring-requestmapping-annotation-with-example/`]:
    "Spring @RequestMapping Annotation with Example",
  [`${GFG}/springboot/how-to-make-a-simple-restcontroller-in-spring-boot/`]:
    "How to Make a Simple RestController in Spring Boot?",
  [`${GFG}/springboot/spring-boot-rest-example/`]: "Spring Boot - REST API Example",
  [`${GFG}/springboot/spring-boot-introduction-to-restful-web-services/`]:
    "Spring Boot - Introduction to RESTful Web Services",
  [`${GFG}/java/how-to-create-a-rest-api-using-java-spring-boot/`]:
    "How to Create a REST API using Java Spring Boot",
  [`${GFG}/springboot/json-using-jackson-in-rest-api-implementation-with-spring-boot/`]:
    "JSON using Jackson in REST API Implementation with Spring Boot",
  [`${GFG}/springboot/exception-handling-in-spring-boot/`]: "Exception Handling in Spring Boot",
  [`${GFG}/java/spring-boot-jdbc/`]: "Spring Boot - JDBC",
  [`${GFG}/java/spring-boot-crud-operations/`]: "Spring Boot - CRUD Operations",
  [`${GFG}/springboot/spring-boot-jparepository-with-example/`]:
    "Spring Boot JpaRepository with Example",
  [`${GFG}/java/spring-boot-crudrepository-with-example/`]:
    "Spring Boot - CrudRepository with Example",
  [`${GFG}/java/spring-boot-mongorepository-with-example/`]:
    "Spring Boot - MongoRepository with Example",
  [`${GFG}/springboot/spring-boot-with-h2-database/`]: "Spring Boot with H2 Database",
  [`${GFG}/java/spring-boot-how-thymeleaf-works/`]: "Spring Boot - How Thymeleaf Works?",
  [`${GFG}/springboot/spring-boot-logging/`]: "Spring Boot - Logging",
  [`${GFG}/springboot/what-is-spring-boot-profiles/`]: "What is Spring Boot Profiles?",
  [`${GFG}/springboot/spring-boot-devtools/`]: "Spring Boot - DevTools",
  [`${GFG}/java/spring-boot-actuator/`]: "Spring Boot Actuator",
  [`${GFG}/springboot/spring-boot-cache-provider/`]: "Spring Boot - Cache Provider",
  [`${GFG}/java/spring-boot-scheduling/`]: "Spring Boot - Scheduling",
  [`${GFG}/java/spring-boot-aopaspect-oriented-programming/`]:
    "Spring Boot - AOP(Aspect Oriented Programming)",
  [`${GFG}/java/spring-boot-kafka-producer-example/`]: "Spring Boot Kafka Producer Example",
  [`${GFG}/java/spring-boot-kafka-consumer-example/`]: "Spring Boot Kafka Consumer Example",
  [`${GFG}/java/what-is-spring-cloud/`]: "What is Spring Cloud",
  [`${GFG}/springboot/spring-boot-interview-questions-and-answers/`]:
    "Spring Boot Interview Questions and Answers",
};

const u = (path: string) => `${GFG}${path}`;

/** [section, topic, GeeksforGeeks URL] in the order a learner should take them. */
export const SPRING_BOOT_ROWS: readonly [string, string, string][] = [
  ["Getting started", "Introduction to Spring Boot", u("/springboot/introduction-to-spring-boot/")],
  ["Getting started", "Spring Boot architecture", u("/springboot/spring-boot-architecture/")],
  [
    "Getting started",
    "Spring vs Spring Boot",
    u("/java/difference-between-spring-and-spring-boot/"),
  ],
  [
    "Getting started",
    "Creating a project (Spring Initializr)",
    u("/springboot/spring-initializr/"),
  ],
  [
    "Getting started",
    "Creating a project in IntelliJ IDEA",
    u("/springboot/how-to-create-a-spring-boot-project-with-intellij-idea/"),
  ],
  ["Getting started", "Starters", u("/springboot/spring-boot-starters/")],
  ["Getting started", "Dependency management", u("/springboot/spring-boot-dependency-management/")],
  [
    "Getting started",
    "@SpringBootApplication",
    u("/advance-java/spring-boot-springbootapplication-annotation/"),
  ],
  [
    "Getting started",
    "CommandLineRunner",
    u("/java/what-is-command-line-runner-interface-in-spring-boot/"),
  ],
  ["Core concepts", "Spring Boot annotations", u("/springboot/spring-boot-annotations/")],
  ["Core concepts", "IoC container", u("/advance-java/spring-ioc-container/")],
  [
    "Core concepts",
    "Dependency injection",
    u("/advance-java/spring-dependency-injection-with-example/"),
  ],
  [
    "Core concepts",
    "BeanFactory vs ApplicationContext",
    u("/springboot/beanfactory-vs-applicationcontext-in-spring/"),
  ],
  [
    "Core concepts",
    "@ComponentScan",
    u("/springboot/spring-componentscan-annotation-with-example/"),
  ],
  ["REST APIs", "@RequestMapping", u("/springboot/spring-requestmapping-annotation-with-example/")],
  [
    "REST APIs",
    "@RestController",
    u("/springboot/how-to-make-a-simple-restcontroller-in-spring-boot/"),
  ],
  [
    "REST APIs",
    "Introduction to RESTful web services",
    u("/springboot/spring-boot-introduction-to-restful-web-services/"),
  ],
  ["REST APIs", "Building a REST API", u("/java/how-to-create-a-rest-api-using-java-spring-boot/")],
  ["REST APIs", "REST API example", u("/springboot/spring-boot-rest-example/")],
  [
    "REST APIs",
    "JSON with Jackson",
    u("/springboot/json-using-jackson-in-rest-api-implementation-with-spring-boot/"),
  ],
  ["REST APIs", "Exception handling", u("/springboot/exception-handling-in-spring-boot/")],
  ["Data access", "JDBC", u("/java/spring-boot-jdbc/")],
  ["Data access", "CRUD operations", u("/java/spring-boot-crud-operations/")],
  ["Data access", "JpaRepository", u("/springboot/spring-boot-jparepository-with-example/")],
  ["Data access", "CrudRepository", u("/java/spring-boot-crudrepository-with-example/")],
  ["Data access", "MongoRepository", u("/java/spring-boot-mongorepository-with-example/")],
  ["Data access", "H2 in-memory database", u("/springboot/spring-boot-with-h2-database/")],
  ["Views", "Thymeleaf", u("/java/spring-boot-how-thymeleaf-works/")],
  ["Production", "Logging", u("/springboot/spring-boot-logging/")],
  ["Production", "Profiles", u("/springboot/what-is-spring-boot-profiles/")],
  ["Production", "DevTools", u("/springboot/spring-boot-devtools/")],
  ["Production", "Actuator", u("/java/spring-boot-actuator/")],
  ["Production", "Caching", u("/springboot/spring-boot-cache-provider/")],
  ["Production", "Scheduling", u("/java/spring-boot-scheduling/")],
  ["Production", "AOP", u("/java/spring-boot-aopaspect-oriented-programming/")],
  ["Messaging and cloud", "Kafka producer", u("/java/spring-boot-kafka-producer-example/")],
  ["Messaging and cloud", "Kafka consumer", u("/java/spring-boot-kafka-consumer-example/")],
  ["Messaging and cloud", "Spring Cloud", u("/java/what-is-spring-cloud/")],
  [
    "Interview",
    "Spring Boot interview questions and answers",
    u("/springboot/spring-boot-interview-questions-and-answers/"),
  ],
];
