import { defineSubject, g, t } from "./define";

/**
 * DBMS and SQL topics, in dependency order. Every GeeksforGeeks path must be present in
 * `verified-links.ts`; anything else falls back to the verified subject landing page.
 */
export const DBMS = defineSubject(
  "dbms",
  {
    url: "https://www.geeksforgeeks.org/dbms/",
    label: "GeeksforGeeks DBMS Tutorial",
  },
  [
    // ── Phase 1 · SQL basics ───────────────────────────────────────────────────
    t("sql-intro", "SQL DDL, DML, DQL, DCL and TCL", "What SQL is", "B", 1, 25, [], "/sql/what-is-sql/"),
    t("sql-commands", "SQL DDL, DML, DQL, DCL and TCL", "DDL, DML, DQL, DCL and TCL commands", "B", 1, 30, ["dbms.sql-intro"], "/sql/sql-ddl-dql-dml-dcl-tcl-commands/", [
      g("/sql/sql-create-table/"),
      g("/sql/sql-insert-statement/"),
    ]),
    t("sql-select", "SELECT, WHERE, ORDER BY and DISTINCT", "SELECT and WHERE", "B", 1, 30, ["dbms.sql-commands"], "/sql/sql-select-query/", [
      g("/sql/sql-where-clause/"),
    ]),
    t("sql-order-distinct", "SELECT, WHERE, ORDER BY and DISTINCT", "ORDER BY and DISTINCT", "B", 1, 25, ["dbms.sql-select"], "/sql/sql-order-by/", [
      g("/sql/sql-distinct-clause/"),
    ]),
    t("sql-aggregates", "Aggregate functions, GROUP BY and HAVING", "Aggregate functions", "B", 1, 30, ["dbms.sql-select"], "/sql/statistical-functions-in-sql/", [
      g("/sql/sql-count-function/"),
    ]),
    t("sql-group-having", "Aggregate functions, GROUP BY and HAVING", "GROUP BY and HAVING", "I", 1, 35, ["dbms.sql-aggregates"], "/sql/sql-group-by/", [
      g("/sql/sql-having-clause-with-examples/"),
    ]),

    // ── Phase 2 · DBMS fundamentals, joins and subqueries ──────────────────────
    t("dbms-intro", "DBMS fundamentals and architecture", "What a DBMS is", "B", 2, 30, [], "/dbms/introduction-of-dbms-database-management-system-set-1/", [
      g("/dbms/difference-between-file-system-and-dbms/"),
    ]),
    t("dbms-architecture", "DBMS fundamentals and architecture", "DBMS architecture and data independence", "B", 2, 30, ["dbms.dbms-intro"], "/dbms/dbms-architecture-2-level-3-level/", [
      g("/dbms/data-abstraction-and-data-independence/"),
    ]),
    t("relational-model", "Relational model and relational algebra", "Relational model", "B", 2, 30, ["dbms.dbms-intro"], "/dbms/relational-model-in-dbms/", [
      g("/dbms/introduction-of-relational-model-and-codd-rules-in-dbms/"),
    ]),
    t("relational-algebra", "Relational model and relational algebra", "Relational algebra", "I", 2, 40, ["dbms.relational-model"], "/dbms/basic-operators-in-relational-algebra-2/", [
      g("/dbms/extended-operators-in-relational-algebra/"),
    ]),
    t("keys", "Primary, candidate, composite and foreign keys", "Keys in the relational model", "B", 2, 30, ["dbms.relational-model"], "/dbms/types-of-keys-in-relational-model-candidate-super-primary-alternate-and-foreign/", [
      g("/sql/composite-key-in-sql/"),
      g("/sql/foreign-key-constraint-in-sql/"),
    ]),
    t("er-diagrams", "ER diagrams and relationship constraints", "ER model and diagrams", "I", 2, 35, ["dbms.keys"], "/dbms/introduction-of-er-model/", [
      g("/dbms/structural-constraints-of-relationships-in-er-model/"),
      g("/dbms/mapping-from-er-model-to-relational-model/"),
    ]),
    t("sql-joins", "INNER, LEFT, RIGHT and FULL JOIN", "INNER, LEFT, RIGHT and FULL joins", "I", 2, 40, ["dbms.keys", "dbms.sql-group-having"], "/sql/sql-join-set-1-inner-left-right-and-full-joins/", [
      g("/sql/sql-left-join/"),
      g("/sql/sql-right-join/"),
      g("/sql/sql-full-join/"),
    ]),
    t("sql-self-cross-joins", "Self joins and cross joins", "Self joins and cross joins", "I", 2, 30, ["dbms.sql-joins"], "/sql/sql-self-join/", [
      g("/sql/sql-cross-join/"),
    ]),
    t("sql-subqueries", "Subqueries, correlated subqueries and EXISTS", "Subqueries", "I", 2, 35, ["dbms.sql-joins"], "/sql/sql-subquery/", [
      g("/sql/nested-queries-in-sql/"),
    ]),
    t("sql-correlated-exists", "Subqueries, correlated subqueries and EXISTS", "Correlated subqueries and EXISTS", "A", 2, 35, ["dbms.sql-subqueries"], "/sql/sql-correlated-subqueries/", [
      g("/sql/sql-exists/"),
    ]),
    t("sql-set-operations", "UNION and set operations", "UNION, INTERSECT and EXCEPT", "I", 2, 30, ["dbms.sql-select"], "/sql/sql-union-operator/", [
      g("/sql/sql-union-all/"),
      g("/sql/sql-intersect-clause/"),
      g("/sql/sql-except-clause/"),
    ]),

    // ── Phase 3 · Advanced SQL, normalization, transactions ────────────────────
    t("sql-cte", "CTEs and window functions", "Common table expressions", "I", 3, 30, ["dbms.sql-subqueries"], "/sql/cte-in-sql/", [
      g("/sql/sql-with-clause/"),
    ]),
    t("sql-window", "CTEs and window functions", "Window functions", "A", 3, 40, ["dbms.sql-cte"], "/sql/window-functions-in-sql/"),
    t("sql-constraints", "Constraints, views and indexes", "Constraints", "B", 3, 30, ["dbms.keys"], "/sql/primary-key-constraint-in-sql/", [
      g("/sql/sql-not-null-constraint/"),
      g("/sql/sql-unique-constraint/"),
      g("/sql/sql-check-constraint/"),
      g("/sql/sql-default-constraint/"),
    ]),
    t("sql-views", "Constraints, views and indexes", "Views", "I", 3, 25, ["dbms.sql-select"], "/sql/sql-create-view-statement/"),
    t("sql-indexes", "Constraints, views and indexes", "Indexes", "I", 3, 35, ["dbms.sql-constraints"], "/sql/sql-indexes/", [
      g("/sql/clustered-and-non-clustered-indexing/"),
    ]),
    t("functional-dependencies", "Functional dependencies and attribute closure", "Functional dependencies", "I", 3, 35, ["dbms.keys"], "/dbms/what-is-functional-dependency-in-dbms/", [
      g("/dbms/types-of-functional-dependencies-in-dbms/"),
      g("/dbms/armstrongs-axioms-in-functional-dependency-in-dbms/"),
    ]),
    t("attribute-closure", "Functional dependencies and attribute closure", "Attribute closure and candidate keys", "A", 3, 40, ["dbms.functional-dependencies"], "/dbms/functional-dependency-and-attribute-closure/", [
      g("/dbms/canonical-cover-of-functional-dependencies-in-dbms/"),
    ], "Practice"),
    t("normalization-intro", "Normalization: 1NF, 2NF, 3NF and BCNF", "Why normalize", "I", 3, 30, ["dbms.functional-dependencies"], "/dbms/introduction-of-database-normalization/", [
      g("/dbms/anomalies-in-relational-model/"),
    ]),
    t("normal-forms", "Normalization: 1NF, 2NF, 3NF and BCNF", "1NF, 2NF, 3NF and BCNF", "A", 3, 45, ["dbms.normalization-intro", "dbms.attribute-closure"], "/dbms/normal-forms-in-dbms/", [
      g("/dbms/how-to-find-the-highest-normal-form-of-a-relation/"),
    ]),
    t("decomposition", "Lossless decomposition and dependency preservation", "Lossless decomposition and dependency preservation", "A", 3, 40, ["dbms.normal-forms"], "/dbms/lossless-decomposition-in-dbms/", [
      g("/dbms/data-base-dependency-preserving-decomposition/"),
      g("/dbms/lossless-join-and-dependency-preserving-decomposition/"),
    ]),
    t("transactions-acid", "Transactions and ACID properties", "Transactions and ACID properties", "I", 3, 35, ["dbms.dbms-intro"], "/dbms/acid-properties-in-dbms/", [
      g("/sql/sql-transactions/"),
    ]),
    t("serializability", "Serializability and concurrency control", "Schedules and serializability", "A", 3, 40, ["dbms.transactions-acid"], "/dbms/types-of-schedules-in-dbms/"),
    t("concurrency-control", "Serializability and concurrency control", "Concurrency control", "A", 3, 35, ["dbms.serializability"], "/dbms/concurrency-control-in-dbms/"),
    t("locking", "Locks and two-phase locking", "Lock-based protocols and two-phase locking", "A", 3, 40, ["dbms.concurrency-control"], "/dbms/lock-based-concurrency-control-protocol-in-dbms/", [
      g("/dbms/multiple-granularity-locking-in-dbms/"),
      g("/dbms/timestamp-based-concurrency-control/"),
    ]),
    t("db-deadlocks", "Deadlocks, logging and recovery", "Deadlocks in DBMS", "A", 3, 30, ["dbms.locking"], "/dbms/deadlock-in-dbms/"),
    t("recovery", "Deadlocks, logging and recovery", "Logging and recovery", "A", 3, 40, ["dbms.transactions-acid"], "/dbms/log-based-recovery-in-dbms/", [
      g("/dbms/database-recovery-techniques-in-dbms/"),
    ]),

    // ── Phase 4 · Storage, indexing and optimization ───────────────────────────
    t("b-trees", "B-trees and B+ trees", "B-trees", "A", 4, 40, ["dbms.sql-indexes"], "/dsa/introduction-of-b-tree-2/"),
    t("b-plus-trees", "B-trees and B+ trees", "B+ trees", "A", 4, 40, ["dbms.b-trees"], "/dbms/introduction-of-b-tree/", [
      g("/dbms/indexing-in-databases-set-1/"),
    ]),
    t("hashing", "Hashing", "Static and dynamic hashing", "A", 4, 35, ["dbms.sql-indexes"], "/dbms/hashing-in-dbms/", [
      g("/dbms/static-hashing-in-dbms/"),
      g("/dbms/dynamic-hashing-in-dbms/"),
      g("/dbms/difference-between-indexing-and-hashing-in-dbms/"),
    ]),
    t("query-optimization", "Query processing and optimization", "Query processing and optimization", "A", 4, 40, ["dbms.relational-algebra", "dbms.sql-indexes"], "/dbms/query-optimization-in-relational-algebra/", [
      g("/sql/sql-performance-tuning/"),
    ]),
    t("distributed-databases", "Distributed databases and NoSQL fundamentals", "Distributed databases", "A", 4, 30, ["dbms.concurrency-control"], "/dbms/distributed-database-system/"),
    t("nosql", "Distributed databases and NoSQL fundamentals", "NoSQL fundamentals", "I", 4, 30, ["dbms.dbms-intro"], "/introduction-to-nosql/", [
      g("/nosql/types-of-nosql-databases/"),
      g("/dbms/nosql-database-design/"),
    ]),

    // ── Phase 5 · Interview preparation ────────────────────────────────────────
    t("dbms-interview", "DBMS interview questions", "Commonly asked DBMS interview questions", "I", 5, 45, ["dbms.normal-forms", "dbms.transactions-acid"], "/dbms/commonly-asked-dbms-interview-questions/", [
      g("/dbms/commonly-asked-dbms-interview-questions-set-2/", "Interview"),
    ], "Interview"),
    t("sql-interview", "DBMS interview questions", "SQL interview questions", "I", 5, 45, ["dbms.sql-correlated-exists", "dbms.sql-window"], "/sql/sql-interview-questions/", [
      g("/sql/sql-query-interview-questions/", "Interview"),
      g("/sql/sql-exercises/", "Practice"),
    ], "Interview"),

    // ── Added 2026-10-29 (appended so existing topic order and ids stay unchanged) ──
    t("relational-calculus", "Relational model and relational algebra", "Relational calculus (tuple and domain)", "A", 2, 35, ["dbms.relational-algebra"], "/dbms/tuple-relational-calculus-trc-in-dbms/", [
      g("/dbms/domain-relational-calculus-in-dbms/"),
    ]),
    t("file-organization", "Indexing and file organization", "File organization", "I", 4, 30, ["dbms.dbms-intro"], "/dbms/file-organization-in-dbms-set-1/", [
      g("/dbms/indexing-in-databases-set-1/"),
    ]),
    t("security", "Database security and integrity", "Database security", "I", 4, 25, ["dbms.sql-constraints"], "/dbms/challenges-of-database-security-in-dbms/"),
  ],
);
