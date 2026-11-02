/**
 * Extra Operating Systems topics, appended after the 40 checklist topics so their ids and saved
 * progress do not change. Each URL is a page already recorded in the verification ledger
 * (verified-links.ts); tests/os-extra.test.ts checks that.
 */

const GFG = "https://www.geeksforgeeks.org";
const u = (path: string) => `${GFG}${path}`;

/** [section, topic, GeeksforGeeks URL] */
export const OS_EXTRA_ROWS: readonly [string, string, string][] = [
  [
    "Fundamentals",
    "Components of an operating system",
    u("/operating-systems/components-of-operating-system/"),
  ],
  [
    "Fundamentals",
    "Functions of an operating system",
    u("/operating-systems/functions-of-operating-system/"),
  ],
  ["Fundamentals", "Operating system services", u("/operating-systems/operating-system-services/")],
  [
    "Processes",
    "Introduction to process management",
    u("/operating-systems/introduction-of-process-management/"),
  ],
  [
    "Processes",
    "Process control block in detail",
    u("/operating-systems/process-control-block-in-os/"),
  ],
  [
    "Processes",
    "Process schedulers",
    u("/operating-systems/process-schedulers-in-operating-system/"),
  ],
  [
    "Processes",
    "Threads in an operating system",
    u("/operating-systems/thread-in-operating-system/"),
  ],
  [
    "Processes",
    "Thread vs process context switch",
    u("/operating-systems/difference-between-thread-context-switch-and-process-context-switch/"),
  ],
  [
    "Scheduling",
    "Preemptive and non-preemptive scheduling",
    u("/operating-systems/preemptive-and-non-preemptive-scheduling/"),
  ],
  [
    "Scheduling",
    "Priority queue scheduling with Gantt chart",
    u(
      "/operating-systems/cpu-scheduling-in-operating-systems-using-priority-queue-with-gantt-chart/",
    ),
  ],
  [
    "Scheduling",
    "Multiple-processor scheduling",
    u("/operating-systems/multiple-processor-scheduling-in-operating-system/"),
  ],
  [
    "Synchronization",
    "Race conditions",
    u("/operating-systems/race-condition-in-operating-systems/"),
  ],
  ["Deadlock", "Handling deadlocks", u("/operating-systems/handling-deadlocks/")],
  [
    "Deadlock",
    "Deadlock detection and recovery",
    u("/operating-systems/deadlock-detection-recovery/"),
  ],
  [
    "Deadlock",
    "Resource allocation graph",
    u("/operating-systems/resource-allocation-graph-rag-in-operating-system/"),
  ],
  [
    "Memory",
    "Free space management",
    u("/operating-systems/free-space-management-in-operating-system/"),
  ],
  ["Memory", "External fragmentation", u("/operating-systems/external-fragmentation-in-os/")],
  [
    "Memory",
    "Fragmentation vs compaction",
    u("/operating-systems/difference-between-fragmentation-and-compaction/"),
  ],
  ["Revision", "Last-minute notes", u("/operating-systems/last-minute-notes-operating-systems/")],
];
