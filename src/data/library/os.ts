import { defineSubject, g, t } from "./define";

/**
 * Operating Systems topics, in dependency order. Every GeeksforGeeks path must be present in
 * `verified-links.ts`; anything else falls back to the verified subject landing page.
 */
export const OS = defineSubject(
  "os",
  {
    url: "https://www.geeksforgeeks.org/operating-systems/operating-systems/",
    label: "GeeksforGeeks Operating System Tutorial",
  },
  [
    // ── Phase 1 · Foundations ──────────────────────────────────────────────────
    t("fundamentals", "OS fundamentals, services and architecture", "What an operating system does", "B", 1, 30, [], "/operating-systems/introduction-of-operating-system-set-1/", [
      g("/operating-systems/functions-of-operating-system/"),
      g("/operating-systems/operating-system-services/"),
    ]),
    t("os-types", "OS fundamentals, services and architecture", "Types of operating systems", "B", 1, 25, ["os.fundamentals"], "/operating-systems/types-of-operating-systems/"),
    t("kernel-architecture", "OS fundamentals, services and architecture", "Kernel and OS components", "B", 1, 30, ["os.fundamentals"], "/operating-systems/kernel-in-operating-system/", [
      g("/operating-systems/components-of-operating-system/"),
    ]),
    t("system-calls", "System calls, interrupts and user/kernel mode", "System calls, interrupts and user/kernel mode", "B", 1, 30, ["os.kernel-architecture"], "/operating-systems/introduction-of-system-call/", [
      g("/user-mode-and-kernel-mode-switching/"),
    ]),
    t("processes", "Processes, threads and process states", "Process basics", "B", 1, 30, ["os.system-calls"], "/operating-systems/process-in-operating-system/", [
      g("/operating-systems/introduction-of-process-management/"),
    ]),
    t("process-states", "Processes, threads and process states", "Process states and transitions", "B", 1, 30, ["os.processes"], "/operating-systems/states-of-a-process-in-operating-systems/"),
    t("threads", "Processes, threads and process states", "Threads and multithreading models", "I", 1, 35, ["os.processes"], "/operating-systems/thread-in-operating-system/", [
      g("/operating-systems/multi-threading-models-in-process-management/"),
      g("/operating-systems/difference-between-user-level-thread-and-kernel-level-thread/"),
    ]),
    t("pcb", "PCB and context switching", "Process Control Block", "B", 1, 25, ["os.process-states"], "/operating-systems/process-control-block-in-os/"),
    t("context-switch", "PCB and context switching", "Context switching", "I", 1, 30, ["os.pcb"], "/operating-systems/context-switch-in-operating-system/", [
      g("/operating-systems/difference-between-thread-context-switch-and-process-context-switch/"),
    ]),
    t("ipc", "Inter-process communication", "Inter-process communication", "I", 1, 30, ["os.processes"], "/operating-systems/inter-process-communication-ipc/"),

    // ── Phase 2 · CPU scheduling ───────────────────────────────────────────────
    t("schedulers", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "Schedulers, dispatcher and preemption", "I", 2, 30, ["os.context-switch"], "/operating-systems/process-schedulers-in-operating-system/", [
      g("/operating-systems/preemptive-and-non-preemptive-scheduling/"),
    ]),
    t("scheduling-overview", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "CPU scheduling criteria and algorithms", "I", 2, 35, ["os.schedulers"], "/operating-systems/cpu-scheduling-in-operating-systems/"),
    t("fcfs-sjf", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "FCFS and SJF", "I", 2, 35, ["os.scheduling-overview"], "/operating-systems/difference-between-fcfs-and-sjf-cpu-scheduling-algorithms/"),
    t("srtf", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "SRTF (preemptive SJF)", "I", 2, 30, ["os.fcfs-sjf"], "/dsa/shortest-remaining-time-first-preemptive-sjf-scheduling-algorithm/"),
    t("priority-rr", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "Priority and Round Robin", "I", 2, 35, ["os.fcfs-sjf"], "/operating-systems/comparison-of-different-cpu-scheduling-algorithms-in-os/"),
    t("gantt-calculations", "Scheduling calculations and Gantt charts", "Gantt charts, waiting and turnaround time", "I", 2, 45, ["os.srtf", "os.priority-rr"], "/operating-systems/cpu-scheduling-in-operating-systems-using-priority-queue-with-gantt-chart/", [], "Practice"),
    t("starvation-aging", "CPU scheduling: FCFS, SJF, SRTF, Priority and Round Robin", "Starvation and aging", "I", 2, 20, ["os.priority-rr"], "/operating-systems/starvation-and-aging-in-operating-systems/"),

    // ── Phase 3 · Synchronization, deadlocks, memory ───────────────────────────
    t("race-conditions", "Critical section problem and race conditions", "Race conditions", "I", 3, 25, ["os.ipc"], "/operating-systems/race-condition-in-operating-systems/"),
    t("critical-section", "Critical section problem and race conditions", "The critical section problem", "I", 3, 35, ["os.race-conditions"], "/operating-systems/critical-section-in-synchronization/", [
      g("/operating-systems/introduction-of-process-synchronization/"),
      g("/operating-systems/solutions-to-critical-section-problem/"),
      g("/dsa/petersons-algorithm-in-process-synchronization/"),
    ]),
    t("mutex-semaphore", "Mutexes, semaphores and monitors", "Mutex vs semaphore", "I", 3, 30, ["os.critical-section"], "/operating-systems/mutex-vs-semaphore/"),
    t("semaphores", "Mutexes, semaphores and monitors", "Semaphores", "I", 3, 35, ["os.mutex-semaphore"], "/operating-systems/semaphores-in-process-synchronization/"),
    t("monitors", "Mutexes, semaphores and monitors", "Monitors", "A", 3, 30, ["os.semaphores"], "/operating-systems/monitors-in-process-synchronization/"),
    t("classical-problems", "Producer-consumer, readers-writers and dining philosophers", "Classical synchronization problems", "A", 3, 45, ["os.semaphores"], "/operating-systems/classical-ipc-problems/"),
    t("deadlock-intro", "Deadlocks, prevention, avoidance and detection", "Deadlock and its conditions", "I", 3, 30, ["os.critical-section"], "/operating-systems/introduction-of-deadlock-in-operating-system/", [
      g("/operating-systems/resource-allocation-graph-rag-in-operating-system/"),
    ]),
    t("deadlock-prevention", "Deadlocks, prevention, avoidance and detection", "Deadlock prevention", "I", 3, 25, ["os.deadlock-intro"], "/operating-systems/deadlock-prevention/"),
    t("bankers-algorithm", "Banker's algorithm", "Deadlock avoidance and Banker's algorithm", "A", 3, 40, ["os.deadlock-intro"], "/operating-systems/bankers-algorithm-in-operating-system-2/"),
    t("deadlock-detection", "Deadlocks, prevention, avoidance and detection", "Deadlock detection and recovery", "I", 3, 25, ["os.deadlock-intro"], "/operating-systems/deadlock-detection-recovery/", [
      g("/operating-systems/handling-deadlocks/"),
    ]),
    t("memory-management", "Memory allocation and fragmentation", "Memory management and allocation", "I", 3, 35, ["os.processes"], "/operating-systems/memory-management-in-operating-system/", [
      g("/operating-systems/difference-between-contiguous-and-noncontiguous-memory-allocation/"),
    ]),
    t("fragmentation", "Memory allocation and fragmentation", "Internal and external fragmentation", "I", 3, 25, ["os.memory-management"], "/operating-systems/external-fragmentation-in-os/", [
      g("/operating-systems/difference-between-fragmentation-and-compaction/"),
    ]),
    t("paging", "Paging, segmentation and virtual memory", "Paging", "I", 3, 35, ["os.fragmentation"], "/operating-systems/paging-in-operating-system/"),
    t("segmentation", "Paging, segmentation and virtual memory", "Segmentation", "I", 3, 30, ["os.paging"], "/operating-systems/segmentation-in-operating-system/"),
    t("virtual-memory", "Paging, segmentation and virtual memory", "Virtual memory", "A", 3, 35, ["os.paging"], "/operating-systems/virtual-memory-in-operating-system/"),

    // ── Phase 4 · Revision and storage ─────────────────────────────────────────
    t("demand-paging", "Demand paging and page faults", "Demand paging and page faults", "A", 4, 35, ["os.virtual-memory"], "/what-is-demand-paging-in-operating-system/", [
      g("/operating-systems/page-fault-handling-in-operating-system/"),
    ]),
    t("page-replacement", "FIFO, LRU and Optimal page replacement", "FIFO, LRU and Optimal page replacement", "A", 4, 45, ["os.demand-paging"], "/operating-systems/page-replacement-algorithms-in-operating-systems/", [], "Practice"),
    t("thrashing", "Thrashing", "Thrashing and the working set", "A", 4, 25, ["os.demand-paging"], "/operating-systems/techniques-to-handle-thrashing/"),
    t("file-systems", "File systems and directory structures", "File systems", "I", 4, 30, ["os.memory-management"], "/operating-systems/file-systems-in-operating-system/"),
    t("directory-structures", "File systems and directory structures", "Directory structures", "I", 4, 25, ["os.file-systems"], "/operating-systems/structures-of-directory-in-operating-system/"),
    t("file-allocation", "File allocation methods", "File allocation methods", "I", 4, 30, ["os.file-systems"], "/operating-systems/file-allocation-methods/", [
      g("/operating-systems/free-space-management-in-operating-system/"),
    ]),
    t("disk-scheduling", "Disk scheduling", "Disk scheduling algorithms", "I", 4, 35, ["os.file-allocation"], "/operating-systems/disk-scheduling-algorithms/", [], "Practice"),
    t("io-management", "I/O management", "I/O subsystem and device management", "I", 4, 30, ["os.system-calls"], "/kernel-i-o-subsystem-in-operating-system/", [
      g("/operating-systems/device-independent-i-o-software-in-operating-system/"),
    ]),
    t("protection-security", "Protection and security", "Protection vs security", "I", 4, 25, ["os.fundamentals"], "/operating-systems/difference-between-security-and-protection/"),
    t("linux-basics", "Linux process and filesystem fundamentals", "Linux overview and architecture", "B", 4, 30, ["os.fundamentals"], "/linux-unix/introduction-to-linux-operating-system/", [
      g("/linux-unix/architecture-of-linux-operating-system/"),
    ]),
    t("linux-filesystem", "Linux process and filesystem fundamentals", "Linux file system and permissions", "I", 4, 30, ["os.linux-basics"], "/linux-unix/linux-file-system/", [
      g("/linux-unix/linux-file-hierarchy-structure/"),
      g("/linux-unix/set-file-permissions-linux/"),
    ]),
    t("linux-processes", "Linux process and filesystem fundamentals", "Linux process management commands", "I", 4, 30, ["os.linux-basics", "os.processes"], "/linux-unix/ps-command-in-linux-with-examples/", [
      g("/linux-unix/top-command-in-linux-with-examples/"),
      g("/linux-unix/kill-command-in-linux-with-examples/"),
    ]),

    // ── Phase 5 · Interview preparation ────────────────────────────────────────
    t("interview-questions", "OS interview questions", "Operating systems interview questions", "I", 5, 45, ["os.deadlock-detection", "os.page-replacement"], "/operating-systems/operating-systems-interview-questions/", [
      g("/operating-systems/memory-management-interview-questions/", "Interview"),
      g("/operating-systems/last-minute-notes-operating-systems/", "Documentation"),
    ], "Interview"),

    // ── Added 2026-10-29 (appended so existing topic order and ids stay unchanged) ──
    t("multiprocessor", "Multiprocessor and distributed systems", "Multiprocessor systems and scheduling", "A", 4, 30, ["os.threads", "os.scheduling-overview"], "/computer-organization-architecture/introduction-of-multiprocessor-and-multicomputer/", [
      g("/operating-systems/multiple-processor-scheduling-in-operating-system/"),
    ]),
    t("distributed", "Multiprocessor and distributed systems", "Distributed systems", "A", 4, 25, ["os.multiprocessor"], "/computer-networks/what-is-a-distributed-system/"),
  ],
);
