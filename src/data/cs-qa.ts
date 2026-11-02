/**
 * Interview question banks for Operating Systems, Computer Networks, DBMS and System Design.
 * Answers are short and written for revision.
 */
import type { InterviewQA } from "./interview-qa";

export const OS_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is an operating system?",
    a: "Software that manages hardware and gives programs a simple, safe way to use the CPU, memory, storage and devices.",
  },
  {
    section: "Basics",
    q: "What are the main functions of an operating system?",
    a: "Process management, memory management, file management, device management, security and user interface.",
  },
  {
    section: "Basics",
    q: "What is the difference between a process and a program?",
    a: "A program is a passive file of instructions. A process is a program in execution, with its own memory, registers and state.",
  },
  {
    section: "Basics",
    q: "What is the difference between a process and a thread?",
    a: "A process has its own address space. Threads in the same process share memory and resources, so they are cheaper to create and switch.",
  },
  {
    section: "Basics",
    q: "What is a system call?",
    a: "A controlled way for a program to ask the kernel for a service, such as opening a file or creating a process. It switches the CPU from user mode to kernel mode.",
  },
  {
    section: "Basics",
    q: "What is the difference between kernel mode and user mode?",
    a: "Kernel mode has full access to hardware and memory. User mode has limited access, and programs must use system calls for protected operations.",
  },
  {
    section: "Basics",
    q: "What is a kernel?",
    a: "The core of the operating system. It runs in kernel mode and manages processes, memory, devices and system calls.",
  },
  {
    section: "Basics",
    q: "What are the types of operating systems?",
    a: "Batch, multiprogramming, time-sharing, real-time, distributed, network and mobile systems.",
  },
  {
    section: "Processes",
    q: "What are the states of a process?",
    a: "New, ready, running, waiting (blocked) and terminated.",
  },
  {
    section: "Processes",
    q: "What is a Process Control Block (PCB)?",
    a: "A data structure the OS keeps for each process. It stores the process id, state, program counter, registers, scheduling information and memory information.",
  },
  {
    section: "Processes",
    q: "What is context switching?",
    a: "Saving the state of the running process to its PCB and loading the state of another process. It costs time, because no useful work happens during the switch.",
  },
  {
    section: "Processes",
    q: "What is a zombie process?",
    a: "A process that has finished but whose parent has not yet read its exit status. Its entry stays in the process table.",
  },
  {
    section: "Processes",
    q: "What is an orphan process?",
    a: "A child process whose parent has ended. In Unix, it is adopted by the init process.",
  },
  {
    section: "Scheduling",
    q: "What is CPU scheduling?",
    a: "Choosing which ready process gets the CPU next, to meet goals such as high CPU use, fast response and fairness.",
  },
  {
    section: "Scheduling",
    q: "What is the difference between preemptive and non-preemptive scheduling?",
    a: "Preemptive scheduling can take the CPU away from a running process. Non-preemptive scheduling lets the process keep the CPU until it finishes or waits.",
  },
  {
    section: "Scheduling",
    q: "Explain FCFS, SJF and Round Robin scheduling.",
    a: "FCFS runs processes in arrival order. SJF runs the shortest job next. Round Robin gives each process a fixed time slice in turn.",
  },
  {
    section: "Scheduling",
    q: "What is starvation, and how is it avoided?",
    a: "A process waits forever because others always get priority. Aging increases the priority of waiting processes over time.",
  },
  {
    section: "Scheduling",
    q: "What is the convoy effect?",
    a: "In FCFS, a long process at the front makes many short processes wait behind it.",
  },
  {
    section: "Synchronization",
    q: "What is a race condition?",
    a: "A bug where the result depends on the timing of threads accessing shared data. Use locks or other synchronization to prevent it.",
  },
  {
    section: "Synchronization",
    q: "What is a critical section?",
    a: "The part of a program that accesses shared data and must run by only one process or thread at a time.",
  },
  {
    section: "Synchronization",
    q: "What are the three requirements of a critical section solution?",
    a: "Mutual exclusion, progress and bounded waiting.",
  },
  {
    section: "Synchronization",
    q: "What is a semaphore?",
    a: "An integer variable with two atomic operations, wait (P) and signal (V). A binary semaphore acts as a lock; a counting semaphore controls access to several resources.",
  },
  {
    section: "Synchronization",
    q: "What is the difference between a mutex and a semaphore?",
    a: "A mutex is a lock that only its owner can release. A semaphore is a counter that any process can signal, so it can coordinate between processes.",
  },
  {
    section: "Synchronization",
    q: "What is a monitor?",
    a: "A high-level construct that bundles shared data with the procedures that access it, and allows only one process inside at a time. It uses condition variables to wait and signal.",
  },
  {
    section: "Synchronization",
    q: "What is the producer-consumer problem?",
    a: "Producers add items to a bounded buffer and consumers remove them. Semaphores or a monitor prevent overflow, underflow and conflicting access.",
  },
  {
    section: "Deadlock",
    q: "What is a deadlock?",
    a: "A set of processes, each waiting for a resource that another process in the set holds, so none can continue.",
  },
  {
    section: "Deadlock",
    q: "What are the four conditions for a deadlock?",
    a: "Mutual exclusion, hold and wait, no preemption and circular wait. All four must hold.",
  },
  {
    section: "Deadlock",
    q: "How can a deadlock be prevented?",
    a: "Break one of the four conditions, for example by requesting all resources at once, allowing preemption, or ordering resource requests to avoid circular waits.",
  },
  {
    section: "Deadlock",
    q: "What is the Banker's algorithm?",
    a: "A deadlock avoidance method. A request is granted only if the system stays in a safe state, meaning every process can still finish in some order.",
  },
  {
    section: "Deadlock",
    q: "What is the difference between deadlock prevention and avoidance?",
    a: "Prevention makes deadlock impossible by design. Avoidance checks each request at run time and denies those that could lead to deadlock.",
  },
  {
    section: "Memory",
    q: "What is virtual memory?",
    a: "A technique that gives each process the illusion of a large private address space, by keeping only the needed pages in physical memory and the rest on disk.",
  },
  {
    section: "Memory",
    q: "What is paging?",
    a: "Dividing memory into fixed-size pages (logical) and frames (physical), so a process can use non-contiguous physical memory.",
  },
  {
    section: "Memory",
    q: "What is segmentation?",
    a: "Dividing a program into variable-size logical segments such as code, stack and data, each with its own base and limit.",
  },
  {
    section: "Memory",
    q: "What is a page fault?",
    a: "An access to a page that is not in physical memory. The OS loads the page from disk and then restarts the instruction.",
  },
  {
    section: "Memory",
    q: "What is thrashing?",
    a: "When a system spends most of its time swapping pages instead of doing useful work, because too many processes need more memory than is available.",
  },
  {
    section: "Memory",
    q: "Name some page replacement algorithms.",
    a: "FIFO, LRU (least recently used), Optimal (replaces the page used furthest in the future, used as a benchmark) and the clock algorithm.",
  },
  {
    section: "Memory",
    q: "What is internal and external fragmentation?",
    a: "Internal fragmentation is wasted space inside an allocated block. External fragmentation is free memory split into small unusable gaps between blocks.",
  },
  {
    section: "File systems and I/O",
    q: "What is a file system?",
    a: "The part of the OS that organizes data into files and directories, and tracks where each file's data is on disk.",
  },
  {
    section: "File systems and I/O",
    q: "What are the file allocation methods?",
    a: "Contiguous, linked and indexed allocation.",
  },
  {
    section: "File systems and I/O",
    q: "What are disk scheduling algorithms?",
    a: "Methods that decide the order of disk requests to reduce seek time, such as FCFS, SSTF, SCAN, C-SCAN and LOOK.",
  },
  {
    section: "Inter-process communication",
    q: "What is inter-process communication (IPC)?",
    a: "Ways for processes to exchange data and coordinate, such as pipes, message queues, shared memory and sockets.",
  },
  {
    section: "Inter-process communication",
    q: "What is the difference between a pipe and shared memory?",
    a: "A pipe passes data in one direction through the kernel. Shared memory lets processes read and write the same memory region directly, which is faster but needs synchronization.",
  },
  {
    section: "Threads",
    q: "What is the difference between user-level and kernel-level threads?",
    a: "User-level threads are managed by a library and are fast to switch, but the kernel sees only the process. Kernel-level threads are managed by the OS and can run on several CPUs.",
  },
  {
    section: "Threads",
    q: "What are the multithreading models?",
    a: "Many-to-one, one-to-one and many-to-many.",
  },
  {
    section: "Security",
    q: "What is the difference between protection and security?",
    a: "Protection controls access to resources inside the system. Security defends the system against outside threats and attacks.",
  },
];

export const CN_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is a computer network?",
    a: "Devices connected together so they can share data and resources.",
  },
  {
    section: "Basics",
    q: "What is the difference between a LAN, MAN and WAN?",
    a: "A LAN covers a building or campus, a MAN covers a city, and a WAN covers a large geographic area, such as the internet.",
  },
  {
    section: "Basics",
    q: "What is bandwidth, throughput and latency?",
    a: "Bandwidth is the maximum data rate of a link. Throughput is the data actually delivered per second. Latency is the delay for data to travel from source to destination.",
  },
  {
    section: "Models",
    q: "What are the layers of the OSI model?",
    a: "Physical, data link, network, transport, session, presentation and application.",
  },
  {
    section: "Models",
    q: "What are the layers of the TCP/IP model?",
    a: "Network access (link), internet, transport and application.",
  },
  {
    section: "Models",
    q: "What is the difference between OSI and TCP/IP?",
    a: "OSI has seven layers and is a reference model. TCP/IP has four layers and is the model the internet actually uses.",
  },
  {
    section: "Models",
    q: "What does encapsulation mean?",
    a: "Each layer adds its own header to the data from the layer above, so the data grows as it goes down the stack, and the receiver removes the headers in reverse.",
  },
  {
    section: "Physical and data link",
    q: "What is a MAC address?",
    a: "A 48-bit hardware address given to a network interface, used for delivery within one local network.",
  },
  {
    section: "Physical and data link",
    q: "What is the difference between a hub, a switch and a router?",
    a: "A hub repeats data to every port. A switch sends frames only to the port with the destination MAC address. A router forwards packets between different networks using IP addresses.",
  },
  {
    section: "Physical and data link",
    q: "What is error detection?",
    a: "Adding redundant bits, such as a parity bit, checksum or CRC, so the receiver can detect corrupted data.",
  },
  {
    section: "Physical and data link",
    q: "What is CSMA/CD?",
    a: "A way for Ethernet hosts to share one medium: listen before sending, and if a collision happens, stop, wait a random time and try again.",
  },
  {
    section: "Physical and data link",
    q: "What is ARP?",
    a: "The Address Resolution Protocol maps an IP address to a MAC address on the local network.",
  },
  {
    section: "Network layer",
    q: "What is an IP address?",
    a: "A logical address that identifies a host on a network. IPv4 uses 32 bits, IPv6 uses 128 bits.",
  },
  {
    section: "Network layer",
    q: "What is subnetting?",
    a: "Dividing a network into smaller networks by borrowing bits from the host part of the address. The subnet mask shows which bits are network bits.",
  },
  {
    section: "Network layer",
    q: "What is CIDR?",
    a: "Classless Inter-Domain Routing writes a network as an address and a prefix length, such as 192.168.1.0/24, instead of fixed classes.",
  },
  {
    section: "Network layer",
    q: "What is NAT?",
    a: "Network Address Translation changes private IP addresses to public ones at a router, so many private hosts can share one public address.",
  },
  {
    section: "Network layer",
    q: "What is the difference between routing and forwarding?",
    a: "Routing decides the best path and builds the routing table. Forwarding moves each packet out of the right interface using that table.",
  },
  {
    section: "Network layer",
    q: "What is the difference between distance vector and link state routing?",
    a: "Distance vector routers share their distance tables with neighbours (for example RIP). Link state routers share the full network map and each computes the shortest paths (for example OSPF).",
  },
  {
    section: "Network layer",
    q: "What is ICMP used for?",
    a: "Sending error and status messages between hosts and routers, for example in ping and traceroute.",
  },
  {
    section: "Transport layer",
    q: "What is the difference between TCP and UDP?",
    a: "TCP is connection-oriented, reliable and ordered, with flow and congestion control. UDP is connectionless, unreliable and faster, with no ordering guarantee.",
  },
  {
    section: "Transport layer",
    q: "Explain the TCP three-way handshake.",
    a: "The client sends SYN, the server replies with SYN-ACK, and the client answers with ACK. The connection is then open.",
  },
  {
    section: "Transport layer",
    q: "Why does TCP use four steps to close a connection?",
    a: "Each side closes its own direction separately: each sends a FIN and waits for the other side's ACK, so data can still flow one way after the first FIN.",
  },
  {
    section: "Transport layer",
    q: "What is flow control?",
    a: "Stopping the sender from overwhelming the receiver. TCP uses a sliding window that the receiver advertises.",
  },
  {
    section: "Transport layer",
    q: "What is congestion control?",
    a: "Slowing the sender when the network is overloaded. TCP uses slow start, congestion avoidance and reactions to packet loss.",
  },
  {
    section: "Transport layer",
    q: "What is a port?",
    a: "A 16-bit number that identifies a specific application or service on a host. Well-known ports include 80 for HTTP and 443 for HTTPS.",
  },
  {
    section: "Application layer",
    q: "What is DNS?",
    a: "The Domain Name System translates domain names such as example.com into IP addresses.",
  },
  {
    section: "Application layer",
    q: "What is the difference between HTTP and HTTPS?",
    a: "HTTPS is HTTP run over TLS, which encrypts the traffic and authenticates the server.",
  },
  {
    section: "Application layer",
    q: "What are common HTTP methods?",
    a: "GET (read), POST (create), PUT (replace), PATCH (partly update) and DELETE.",
  },
  {
    section: "Application layer",
    q: "What are the HTTP status code classes?",
    a: "1xx informational, 2xx success, 3xx redirection, 4xx client error and 5xx server error.",
  },
  {
    section: "Application layer",
    q: "What does DHCP do?",
    a: "It gives a device an IP address, subnet mask, default gateway and DNS server automatically when it joins a network.",
  },
  {
    section: "Application layer",
    q: "What is the difference between a cookie and a session?",
    a: "A cookie is stored in the browser and sent with each request. A session keeps the data on the server, identified by a session id that is often stored in a cookie.",
  },
  {
    section: "Security and tools",
    q: "What is a firewall?",
    a: "A device or software that filters traffic according to rules, such as allowing only certain ports or addresses.",
  },
  {
    section: "Security and tools",
    q: "What is a VPN?",
    a: "A virtual private network that creates an encrypted tunnel over a public network, so traffic is private between the two ends.",
  },
  {
    section: "Security and tools",
    q: "What is a DDoS attack?",
    a: "A distributed denial-of-service attack floods a target with traffic from many sources, so real users cannot get through.",
  },
  {
    section: "Security and tools",
    q: "What does the ping command do?",
    a: "It sends ICMP echo requests to check that a host can be reached and to measure round-trip time.",
  },
  {
    section: "Security and tools",
    q: "What does traceroute show?",
    a: "The path packets take to a destination, listing each router they pass and the delay at each hop.",
  },
];

export const DBMS_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is a DBMS?",
    a: "Software that stores, retrieves and manages data in a structured way, and enforces rules such as integrity and security.",
  },
  {
    section: "Basics",
    q: "What is the difference between a DBMS and a file system?",
    a: "A DBMS provides data independence, integrity constraints, concurrency control, recovery and query languages. A file system does not provide these by itself.",
  },
  {
    section: "Basics",
    q: "What is data independence?",
    a: "The ability to change the schema at one level without changing the level above it. Logical data independence changes the logical schema without changing applications. Physical data independence changes storage without changing the logical schema.",
  },
  {
    section: "Basics",
    q: "What are the three levels of DBMS architecture?",
    a: "External (views for users), conceptual (the logical structure of the whole database) and internal (how data is physically stored).",
  },
  {
    section: "Models",
    q: "What is a relational model?",
    a: "A model that stores data in tables (relations) made of rows (tuples) and columns (attributes).",
  },
  {
    section: "Models",
    q: "What is a schema and an instance?",
    a: "The schema is the design of the database and rarely changes. The instance is the data stored at one moment in time.",
  },
  {
    section: "Keys",
    q: "What is a super key?",
    a: "A set of one or more attributes that uniquely identifies each row.",
  },
  {
    section: "Keys",
    q: "What is a candidate key?",
    a: "A minimal super key: unique, and no attribute can be removed without losing uniqueness.",
  },
  {
    section: "Keys",
    q: "What is a primary key?",
    a: "The candidate key chosen to identify rows. It cannot be NULL and must be unique.",
  },
  {
    section: "Keys",
    q: "What is a foreign key?",
    a: "An attribute in one table that refers to the primary key of another table, to enforce referential integrity.",
  },
  {
    section: "Keys",
    q: "What is the difference between a primary key and a unique key?",
    a: "A table has one primary key, which cannot be NULL. It can have several unique keys, which may allow one NULL value depending on the database.",
  },
  {
    section: "ER model",
    q: "What is an ER diagram?",
    a: "A diagram that shows entities, their attributes and the relationships between them. It is used to design a database.",
  },
  {
    section: "ER model",
    q: "What are the types of relationships?",
    a: "One-to-one, one-to-many and many-to-many.",
  },
  {
    section: "ER model",
    q: "How is a many-to-many relationship mapped to tables?",
    a: "With a separate junction table that holds the primary keys of both related tables.",
  },
  {
    section: "Functional dependencies",
    q: "What is a functional dependency?",
    a: "A constraint X → Y, meaning that rows with the same X value must have the same Y value.",
  },
  {
    section: "Functional dependencies",
    q: "What is attribute closure?",
    a: "The set of all attributes that can be determined from a given set of attributes using the functional dependencies.",
  },
  {
    section: "Normalization",
    q: "What is normalization?",
    a: "Organising tables to remove redundancy and update, insert and delete anomalies.",
  },
  {
    section: "Normalization",
    q: "What is the first normal form (1NF)?",
    a: "Every attribute holds atomic values, with no repeating groups or lists in a cell.",
  },
  {
    section: "Normalization",
    q: "What is the second normal form (2NF)?",
    a: "The table is in 1NF and every non-key attribute depends on the whole candidate key, not part of it. It matters only for composite keys.",
  },
  {
    section: "Normalization",
    q: "What is the third normal form (3NF)?",
    a: "The table is in 2NF and no non-key attribute depends on another non-key attribute (no transitive dependency).",
  },
  {
    section: "Normalization",
    q: "What is BCNF?",
    a: "A stronger form of 3NF: for every non-trivial functional dependency X → Y, X must be a super key.",
  },
  {
    section: "Normalization",
    q: "What is denormalization?",
    a: "Deliberately adding redundancy to a normalized design, usually to make read queries faster.",
  },
  {
    section: "SQL",
    q: "What is the difference between DDL, DML, DQL, DCL and TCL?",
    a: "DDL defines structure (CREATE, ALTER, DROP). DML changes data (INSERT, UPDATE, DELETE). DQL reads data (SELECT). DCL controls access (GRANT, REVOKE). TCL manages transactions (COMMIT, ROLLBACK).",
  },
  {
    section: "SQL",
    q: "What is the difference between WHERE and HAVING?",
    a: "WHERE filters individual rows before grouping. HAVING filters groups after aggregation.",
  },
  {
    section: "SQL",
    q: "What is the difference between DELETE, TRUNCATE and DROP?",
    a: "DELETE removes chosen rows and can be rolled back. TRUNCATE removes all rows quickly and is usually not rolled back. DROP removes the whole table.",
  },
  {
    section: "SQL",
    q: "What are the types of joins?",
    a: "INNER JOIN (matching rows only), LEFT, RIGHT and FULL OUTER joins (keep unmatched rows from one or both sides), and CROSS JOIN (every combination).",
  },
  {
    section: "SQL",
    q: "What is a subquery?",
    a: "A query nested inside another query. A correlated subquery depends on the outer row and runs once for each outer row.",
  },
  {
    section: "SQL",
    q: "What is the difference between UNION and UNION ALL?",
    a: "UNION removes duplicate rows from the combined result. UNION ALL keeps all rows and is faster.",
  },
  {
    section: "Transactions",
    q: "What is a transaction?",
    a: "A group of operations that must succeed or fail together, as one unit.",
  },
  {
    section: "Transactions",
    q: "What are the ACID properties?",
    a: "Atomicity (all or nothing), consistency (rules hold before and after), isolation (concurrent transactions do not interfere) and durability (committed data survives a crash).",
  },
  {
    section: "Transactions",
    q: "What is a schedule, and what is serializability?",
    a: "A schedule is the order in which operations of several transactions run. A schedule is serializable if its result equals some serial order of the same transactions.",
  },
  {
    section: "Transactions",
    q: "What is a dirty read?",
    a: "Reading data written by another transaction that has not committed yet. That data may later be rolled back.",
  },
  {
    section: "Transactions",
    q: "What are the transaction isolation levels?",
    a: "Read uncommitted, read committed, repeatable read and serializable. Higher levels prevent more anomalies but allow less concurrency.",
  },
  {
    section: "Concurrency and recovery",
    q: "What is a lock?",
    a: "A way to stop other transactions from using a data item in a conflicting way while one transaction works on it. Shared locks allow reads; exclusive locks allow writes.",
  },
  {
    section: "Concurrency and recovery",
    q: "What is two-phase locking (2PL)?",
    a: "A protocol where a transaction first acquires all the locks it needs and then releases them. It guarantees serializability.",
  },
  {
    section: "Concurrency and recovery",
    q: "What is a deadlock in a database?",
    a: "Two or more transactions each hold a lock the other needs. The DBMS detects it and aborts one transaction.",
  },
  {
    section: "Concurrency and recovery",
    q: "What is a write-ahead log?",
    a: "A log where every change is written before the data itself. After a crash the DBMS replays committed changes and undoes the rest.",
  },
  {
    section: "Indexing",
    q: "What is an index?",
    a: "A separate structure that speeds up searches on a column, at the cost of extra storage and slower writes.",
  },
  {
    section: "Indexing",
    q: "What is the difference between a clustered and a non-clustered index?",
    a: "A clustered index sorts the table rows themselves, so a table has only one. A non-clustered index is a separate structure that points to the rows.",
  },
  {
    section: "Indexing",
    q: "What is a B+ tree?",
    a: "A balanced tree where all data is in the leaf nodes, which are linked for range queries. It is the most common index structure in databases.",
  },
  {
    section: "Indexing",
    q: "What is hashing used for in a DBMS?",
    a: "Fast lookup of a row by the hash of its key, best for exact matches rather than ranges.",
  },
  {
    section: "Advanced",
    q: "What is a distributed database?",
    a: "A database whose data is stored across several machines that work together and appear as one database to users.",
  },
  {
    section: "Advanced",
    q: "What is the difference between SQL and NoSQL databases?",
    a: "SQL databases use fixed schemas and ACID transactions. NoSQL databases use flexible models such as documents, key-value or graphs, and often trade some consistency for scale.",
  },
  {
    section: "Advanced",
    q: "What is query optimization?",
    a: "Choosing the cheapest way to run a query, such as which index to use and in what order to join tables.",
  },
];

export const SYSTEM_DESIGN_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is system design?",
    a: "Planning how the parts of a software system fit together to meet requirements for scale, speed, reliability and cost.",
  },
  {
    section: "Basics",
    q: "What is the difference between functional and non-functional requirements?",
    a: "Functional requirements say what the system does. Non-functional requirements say how well it does it, such as latency, availability and security.",
  },
  {
    section: "Basics",
    q: "What is the difference between high-level and low-level design?",
    a: "High-level design shows the main components and how they connect. Low-level design covers classes, data structures and the internals of each component.",
  },
  {
    section: "Basics",
    q: "How do you start a system design interview?",
    a: "Clarify the requirements and scope, estimate the scale, sketch a high-level design, then deep-dive into the hardest parts and discuss trade-offs.",
  },
  {
    section: "Scaling",
    q: "What is the difference between vertical and horizontal scaling?",
    a: "Vertical scaling adds more power to one machine. Horizontal scaling adds more machines. Horizontal scaling is usually more resilient but needs more design work.",
  },
  {
    section: "Scaling",
    q: "What is a load balancer?",
    a: "A component that spreads incoming requests across several servers, so no single server is overloaded and a failed server can be skipped.",
  },
  {
    section: "Scaling",
    q: "What are common load balancing algorithms?",
    a: "Round robin, least connections, weighted round robin and IP hash.",
  },
  {
    section: "Scaling",
    q: "What is a CDN?",
    a: "A network of servers around the world that caches static content close to users, to reduce latency and load on the origin.",
  },
  {
    section: "Scaling",
    q: "What is database replication?",
    a: "Keeping copies of the same data on several database servers, to improve read capacity and availability. A leader-follower setup sends writes to one leader.",
  },
  {
    section: "Scaling",
    q: "What is database sharding?",
    a: "Splitting one large database into smaller pieces (shards) on different servers, each holding part of the data, usually chosen by a shard key.",
  },
  {
    section: "Caching",
    q: "What is caching?",
    a: "Keeping a copy of frequently used data in a fast store, such as memory, to avoid slow repeated work.",
  },
  {
    section: "Caching",
    q: "What are the caching strategies?",
    a: "Cache-aside (the app loads data into the cache on a miss), write-through (write to the cache and database together), write-back (write to the cache first and the database later) and read-through.",
  },
  {
    section: "Caching",
    q: "What is cache eviction?",
    a: "Removing items from a full cache, using policies such as LRU (least recently used), LFU (least frequently used) or FIFO.",
  },
  {
    section: "Caching",
    q: "What is the cache invalidation problem?",
    a: "Keeping the cache correct when the underlying data changes. It is hard because stale data may be served until the entry expires or is removed.",
  },
  {
    section: "Consistency and theorems",
    q: "What is the CAP theorem?",
    a: "A distributed system can give at most two of consistency, availability and partition tolerance. Since network partitions happen, the real choice is between consistency and availability during a partition.",
  },
  {
    section: "Consistency and theorems",
    q: "What is eventual consistency?",
    a: "A guarantee that replicas will converge to the same value if no new writes happen, but reads may briefly return old data.",
  },
  {
    section: "Consistency and theorems",
    q: "What is consistent hashing?",
    a: "A way to assign keys to servers so that adding or removing a server moves only a small share of the keys.",
  },
  {
    section: "Consistency and theorems",
    q: "What is the difference between SQL and NoSQL for a system design?",
    a: "SQL gives strong consistency, joins and fixed schemas. NoSQL gives flexible schemas and easy horizontal scaling, often with weaker consistency.",
  },
  {
    section: "Communication",
    q: "What is the difference between a message queue and pub-sub?",
    a: "A message queue delivers each message to one consumer. Pub-sub delivers each message to all subscribers of a topic.",
  },
  {
    section: "Communication",
    q: "What is an API gateway?",
    a: "A single entry point that routes requests to services and handles tasks such as authentication, rate limiting and logging.",
  },
  {
    section: "Communication",
    q: "What is rate limiting?",
    a: "Limiting how many requests a client can make in a time window, to protect the system. Common algorithms are token bucket, leaky bucket and fixed or sliding window counters.",
  },
  {
    section: "Communication",
    q: "What is idempotency?",
    a: "An operation that gives the same result if it is repeated, such as a PUT that sets a value. It makes retries safe.",
  },
  {
    section: "Architecture",
    q: "What is the difference between a monolith and microservices?",
    a: "A monolith is one deployable application. Microservices are small services that are deployed and scaled independently and talk over the network.",
  },
  {
    section: "Architecture",
    q: "What is a circuit breaker?",
    a: "A pattern that stops calls to a failing service for a while and returns a fallback, so failures do not spread.",
  },
  {
    section: "Architecture",
    q: "What is service discovery?",
    a: "A way for services to find the network addresses of other services, usually through a registry that tracks which instances are healthy.",
  },
  {
    section: "Reliability",
    q: "What is availability and how is it measured?",
    a: "The share of time a system is up and working, often written as a percentage such as 99.9%. It is calculated as uptime divided by total time.",
  },
  {
    section: "Reliability",
    q: "What is fault tolerance?",
    a: "Continuing to work correctly when some parts fail, usually through redundancy such as replicas and failover.",
  },
  {
    section: "Reliability",
    q: "What is failover?",
    a: "Switching automatically to a standby component when the main one fails.",
  },
  {
    section: "Reliability",
    q: "What is monitoring and why is it important?",
    a: "Collecting metrics, logs and traces, and alerting when something goes wrong, so problems are found before users report them.",
  },
  {
    section: "Estimation",
    q: "Why do you estimate capacity in a system design?",
    a: "Estimates of users, requests per second, storage and bandwidth show what design choices are needed, such as how many servers and how much storage.",
  },
  {
    section: "Common designs",
    q: "How would you design a URL shortener?",
    a: "Generate a short unique code for each long URL (for example with base-62 encoding of an id), store the mapping in a database with a cache in front, and redirect on lookup.",
  },
  {
    section: "Common designs",
    q: "How would you design a rate limiter?",
    a: "Track request counts per user or API key in a fast shared store such as Redis, using a token bucket or sliding window, and reject requests over the limit.",
  },
  {
    section: "Common designs",
    q: "How would you design a chat application?",
    a: "Use WebSockets for real-time delivery, store messages in a database partitioned by chat, send push notifications to offline users, and track delivery and read status.",
  },
  {
    section: "Common designs",
    q: "How would you design a news feed?",
    a: "Fan-out on write (precompute each user's feed when a post is made) or fan-out on read (build the feed when it is requested), with caching, and rank the posts.",
  },
  {
    section: "Common designs",
    q: "How would you design a notification system?",
    a: "Use a queue to receive notification events, workers to send them through email, SMS or push providers, retries for failures, and user preferences to decide what to send.",
  },
  {
    section: "Common designs",
    q: "How would you design a video streaming service?",
    a: "Store videos as chunks in several resolutions, serve them through a CDN, and let the player switch quality based on bandwidth.",
  },
  {
    section: "Common designs",
    q: "How would you design a web crawler?",
    a: "A URL frontier queue, workers that fetch pages, a politeness delay per host, de-duplication of URLs, and storage of the extracted content.",
  },
];
