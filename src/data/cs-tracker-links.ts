/**
 * Topic-level links for the OS, Computer Networks, DBMS and System Design trackers.
 * Keys are the exact checklist names. Each URL is a page in the verification ledger, or the
 * subject landing page where no page fits the topic. tests/cs-tracker-links.test.ts checks this.
 */

export const OS_LINKS: Readonly<Record<string, string>> = {
  "Introduction to operating systems":
    "https://www.geeksforgeeks.org/operating-systems/introduction-of-operating-system-set-1/",
  "Types of OS: batch, time-sharing, distributed, real-time":
    "https://www.geeksforgeeks.org/operating-systems/types-of-operating-systems/",
  "Process vs thread":
    "https://www.geeksforgeeks.org/operating-systems/process-in-operating-system/",
  "Process states and process control block":
    "https://www.geeksforgeeks.org/operating-systems/states-of-a-process-in-operating-systems/",
  "Process scheduling algorithms: FCFS, SJF, Priority":
    "https://www.geeksforgeeks.org/operating-systems/difference-between-fcfs-and-sjf-cpu-scheduling-algorithms/",
  "Round robin scheduling":
    "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/",
  "Multilevel queue and feedback queue scheduling":
    "https://www.geeksforgeeks.org/operating-systems/comparison-of-different-cpu-scheduling-algorithms-in-os/",
  "CPU scheduling criteria":
    "https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/",
  "Context switching":
    "https://www.geeksforgeeks.org/operating-systems/context-switch-in-operating-system/",
  "Threads: user-level vs kernel-level":
    "https://www.geeksforgeeks.org/operating-systems/difference-between-user-level-thread-and-kernel-level-thread/",
  "Multithreading models":
    "https://www.geeksforgeeks.org/operating-systems/multi-threading-models-in-process-management/",
  "Process synchronization":
    "https://www.geeksforgeeks.org/operating-systems/introduction-of-process-synchronization/",
  "Critical section problem":
    "https://www.geeksforgeeks.org/operating-systems/critical-section-in-synchronization/",
  "Peterson's solution":
    "https://www.geeksforgeeks.org/operating-systems/solutions-to-critical-section-problem/",
  "Semaphores (binary and counting)":
    "https://www.geeksforgeeks.org/operating-systems/semaphores-in-process-synchronization/",
  "Mutex vs semaphore": "https://www.geeksforgeeks.org/operating-systems/mutex-vs-semaphore/",
  Monitors: "https://www.geeksforgeeks.org/operating-systems/monitors-in-process-synchronization/",
  "Classical synchronization problems (producer-consumer, readers-writers, dining philosophers)":
    "https://www.geeksforgeeks.org/operating-systems/classical-ipc-problems/",
  "Deadlock: necessary conditions":
    "https://www.geeksforgeeks.org/operating-systems/introduction-of-deadlock-in-operating-system/",
  "Deadlock prevention, avoidance and detection":
    "https://www.geeksforgeeks.org/operating-systems/deadlock-prevention/",
  "Banker's algorithm":
    "https://www.geeksforgeeks.org/operating-systems/bankers-algorithm-in-operating-system-2/",
  "Memory management basics":
    "https://www.geeksforgeeks.org/operating-systems/memory-management-in-operating-system/",
  "Contiguous memory allocation":
    "https://www.geeksforgeeks.org/operating-systems/difference-between-contiguous-and-noncontiguous-memory-allocation/",
  Paging: "https://www.geeksforgeeks.org/operating-systems/paging-in-operating-system/",
  Segmentation: "https://www.geeksforgeeks.org/operating-systems/segmentation-in-operating-system/",
  "Virtual memory":
    "https://www.geeksforgeeks.org/operating-systems/virtual-memory-in-operating-system/",
  "Page replacement algorithms: FIFO, LRU, Optimal":
    "https://www.geeksforgeeks.org/operating-systems/page-replacement-algorithms-in-operating-systems/",
  Thrashing: "https://www.geeksforgeeks.org/operating-systems/techniques-to-handle-thrashing/",
  "Demand paging":
    "https://www.geeksforgeeks.org/operating-systems/page-fault-handling-in-operating-system/",
  "File systems basics":
    "https://www.geeksforgeeks.org/operating-systems/file-systems-in-operating-system/",
  "File allocation methods":
    "https://www.geeksforgeeks.org/operating-systems/file-allocation-methods/",
  "Directory structures":
    "https://www.geeksforgeeks.org/operating-systems/structures-of-directory-in-operating-system/",
  "Disk scheduling algorithms: FCFS, SCAN, C-SCAN":
    "https://www.geeksforgeeks.org/operating-systems/disk-scheduling-algorithms/",
  "I/O management":
    "https://www.geeksforgeeks.org/operating-systems/device-independent-i-o-software-in-operating-system/",
  "Interrupts and system calls":
    "https://www.geeksforgeeks.org/operating-systems/introduction-of-system-call/",
  "Kernel vs user mode":
    "https://www.geeksforgeeks.org/operating-systems/kernel-in-operating-system/",
  "Inter-process communication (IPC)":
    "https://www.geeksforgeeks.org/operating-systems/inter-process-communication-ipc/",
  "Pipes, message queues, shared memory":
    "https://www.geeksforgeeks.org/operating-systems/inter-process-communication-ipc/",
  "Deadlock vs livelock vs starvation":
    "https://www.geeksforgeeks.org/operating-systems/starvation-and-aging-in-operating-systems/",
  "Operating system security basics":
    "https://www.geeksforgeeks.org/operating-systems/difference-between-security-and-protection/",
};

export const CN_LINKS: Readonly<Record<string, string>> = {
  "Introduction to computer networks":
    "https://www.geeksforgeeks.org/computer-networks/basics-computer-networking/",
  "OSI model layers":
    "https://www.geeksforgeeks.org/computer-networks/open-systems-interconnection-model-osi/",
  "TCP/IP model": "https://www.geeksforgeeks.org/computer-networks/tcp-ip-model/",
  "Difference between OSI and TCP/IP":
    "https://www.geeksforgeeks.org/computer-networks/difference-between-osi-model-and-tcp-ip-model/",
  "Physical layer basics":
    "https://www.geeksforgeeks.org/computer-networks/physical-layer-in-osi-model/",
  "Data link layer and framing":
    "https://www.geeksforgeeks.org/computer-networks/framing-in-data-link-layer/",
  "Error detection and correction (CRC, checksum)":
    "https://www.geeksforgeeks.org/computer-networks/error-detection-in-computer-networks/",
  "MAC addresses and switching":
    "https://www.geeksforgeeks.org/computer-networks/mac-address-in-computer-network/",
  "Network layer and IP addressing":
    "https://www.geeksforgeeks.org/computer-networks/network-layer-in-osi-model/",
  "IPv4 vs IPv6":
    "https://www.geeksforgeeks.org/computer-networks/differences-between-ipv4-and-ipv6/",
  "Subnetting and CIDR":
    "https://www.geeksforgeeks.org/computer-networks/introduction-to-subnetting/",
  "Routing algorithms: distance vector, link state":
    "https://www.geeksforgeeks.org/computer-networks/distance-vector-routing-dvr-protocol/",
  "Routing protocols: RIP, OSPF, BGP":
    "https://www.geeksforgeeks.org/computer-networks/routing-information-protocol-rip/",
  "Transport layer overview":
    "https://www.geeksforgeeks.org/computer-networks/transport-layer-in-osi-model/",
  "TCP vs UDP": "https://www.geeksforgeeks.org/computer-networks/differences-between-tcp-and-udp/",
  "TCP three-way handshake":
    "https://www.geeksforgeeks.org/computer-networks/tcp-3-way-handshake-process/",
  "TCP connection termination":
    "https://www.geeksforgeeks.org/computer-networks/tcp-connection-termination/",
  "Flow control and congestion control":
    "https://www.geeksforgeeks.org/computer-networks/congestion-control-in-computer-networks/",
  "Sliding window protocol":
    "https://www.geeksforgeeks.org/computer-networks/sliding-window-protocol-set-2-receiver-side/",
  "Application layer protocols overview":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
  "HTTP vs HTTPS": "https://www.geeksforgeeks.org/html/what-is-http/",
  "HTTP methods and status codes": "https://www.geeksforgeeks.org/html/what-is-http/",
  "DNS resolution process":
    "https://www.geeksforgeeks.org/computer-networks/domain-name-system-dns-in-application-layer/",
  DHCP: "https://www.geeksforgeeks.org/computer-networks/dynamic-host-configuration-protocol-dhcp/",
  "FTP and SMTP basics":
    "https://www.geeksforgeeks.org/computer-networks/file-transfer-protocol-ftp-in-application-layer/",
  "Sockets and socket programming basics":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
  "Network address translation (NAT)":
    "https://www.geeksforgeeks.org/computer-networks/network-address-translation-nat/",
  "Firewalls and proxies":
    "https://www.geeksforgeeks.org/computer-networks/introduction-of-firewall-in-computer-network/",
  "VPN basics":
    "https://www.geeksforgeeks.org/computer-networks/what-is-vpn-how-it-works-types-of-vpn/",
  "Wireless networking basics":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
  "Network topologies": "https://www.geeksforgeeks.org/computer-networks/network-topology/",
  "Collision domain vs broadcast domain":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
  "ARP and RARP": "https://www.geeksforgeeks.org/computer-networks/arp-protocol/",
  "Ports and well-known port numbers":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
  "Load balancing basics":
    "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
};

export const DBMS_LINKS: Readonly<Record<string, string>> = {
  "Introduction to DBMS":
    "https://www.geeksforgeeks.org/dbms/introduction-of-dbms-database-management-system-set-1/",
  "DBMS vs File System":
    "https://www.geeksforgeeks.org/dbms/difference-between-file-system-and-dbms/",
  "Database Architecture": "https://www.geeksforgeeks.org/dbms/dbms-architecture-2-level-3-level/",
  "Data Models":
    "https://www.geeksforgeeks.org/dbms/introduction-of-relational-model-and-codd-rules-in-dbms/",
  "ER Model": "https://www.geeksforgeeks.org/dbms/introduction-of-er-model/",
  "Entities and Attributes": "https://www.geeksforgeeks.org/dbms/introduction-of-er-model/",
  Relationships:
    "https://www.geeksforgeeks.org/dbms/structural-constraints-of-relationships-in-er-model/",
  Keys: "https://www.geeksforgeeks.org/dbms/types-of-keys-in-relational-model-candidate-super-primary-alternate-and-foreign/",
  "Primary Key": "https://www.geeksforgeeks.org/sql/primary-key-constraint-in-sql/",
  "Foreign Key": "https://www.geeksforgeeks.org/sql/foreign-key-constraint-in-sql/",
  "Candidate Key":
    "https://www.geeksforgeeks.org/dbms/types-of-keys-in-relational-model-candidate-super-primary-alternate-and-foreign/",
  "Relational Model": "https://www.geeksforgeeks.org/dbms/relational-model-in-dbms/",
  "Functional Dependencies":
    "https://www.geeksforgeeks.org/dbms/what-is-functional-dependency-in-dbms/",
  Normalization: "https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/",
  "1NF": "https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/",
  "2NF": "https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/",
  "3NF": "https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/",
  BCNF: "https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/",
  "SQL Basics": "https://www.geeksforgeeks.org/sql/what-is-sql/",
  "SQL Joins": "https://www.geeksforgeeks.org/sql/sql-join-set-1-inner-left-right-and-full-joins/",
  Subqueries: "https://www.geeksforgeeks.org/sql/sql-subquery/",
  Transactions: "https://www.geeksforgeeks.org/sql/sql-transactions/",
  "ACID Properties": "https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/",
  "Concurrency Control": "https://www.geeksforgeeks.org/dbms/concurrency-control-in-dbms/",
  Locks: "https://www.geeksforgeeks.org/dbms/lock-based-concurrency-control-protocol-in-dbms/",
  Indexing: "https://www.geeksforgeeks.org/dbms/indexing-in-databases-set-1/",
  "B-Tree / B+ Tree": "https://www.geeksforgeeks.org/dbms/introduction-of-b-tree/",
  "Views and Procedures": "https://www.geeksforgeeks.org/sql/sql-create-view-statement/",
  "DBMS Revision": "https://www.geeksforgeeks.org/dbms/dbms/",
  "DBMS Full Revision": "https://www.geeksforgeeks.org/dbms/dbms/",
};

export const SYSTEM_DESIGN_LINKS: Readonly<Record<string, string>> = {
  "What is system design and why it matters":
    "https://www.geeksforgeeks.org/system-design/getting-started-with-system-design/",
  "Functional vs non-functional requirements":
    "https://www.geeksforgeeks.org/system-design/what-is-requirements-gathering-process/",
  "Vertical vs horizontal scaling":
    "https://www.geeksforgeeks.org/system-design/system-design-horizontal-and-vertical-scaling/",
  "Load balancers":
    "https://www.geeksforgeeks.org/system-design/what-is-load-balancer-system-design/",
  "Caching strategies (write-through, write-back, cache-aside)":
    "https://www.geeksforgeeks.org/system-design/caching-system-design-concept-for-beginners/",
  "CDN and static asset delivery":
    "https://www.geeksforgeeks.org/system-design/what-is-content-delivery-networkcdn-in-system-design/",
  "Database scaling: replication and sharding":
    "https://www.geeksforgeeks.org/system-design/database-sharding-a-system-design-concept/",
  "SQL vs NoSQL trade-offs":
    "https://www.geeksforgeeks.org/system-design/which-database-to-choose-while-designing-a-system-sql-or-nosql/",
  "CAP theorem": "https://www.geeksforgeeks.org/system-design/cap-theorem-in-system-design/",
  "Consistent hashing": "https://www.geeksforgeeks.org/system-design/consistent-hashing/",
  "Rate limiting algorithms":
    "https://www.geeksforgeeks.org/system-design/rate-limiting-algorithms-system-design/",
  "API gateway": "https://www.geeksforgeeks.org/system-design/what-is-api-gateway-system-design/",
  "Microservices vs monolith":
    "https://www.geeksforgeeks.org/software-engineering/monolithic-vs-microservices-architecture/",
  "Service discovery": "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Message queues (Kafka, RabbitMQ)":
    "https://www.geeksforgeeks.org/system-design/message-queues-system-design/",
  "Pub-sub architecture": "https://www.geeksforgeeks.org/system-design/what-is-pub-sub/",
  "Event-driven architecture":
    "https://www.geeksforgeeks.org/system-design/event-driven-architecture-system-design/",
  "Data partitioning strategies":
    "https://www.geeksforgeeks.org/system-design/data-partitioning-techniques/",
  "Database indexing for scale": "https://www.geeksforgeeks.org/dbms/indexing-in-databases-set-1/",
  "Consistency models: strong vs eventual":
    "https://www.geeksforgeeks.org/system-design/consistency-patterns/",
  "Idempotency in APIs": "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Designing a URL shortener":
    "https://www.geeksforgeeks.org/system-design/rate-limiting-in-system-design/",
  "Designing a rate limiter":
    "https://www.geeksforgeeks.org/system-design/desiging-facebook-messenger-system-design-interview/",
  "Designing a chat application":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Designing a news feed system":
    "https://www.geeksforgeeks.org/system-design/design-dropbox-a-system-design-interview-question/",
  "Designing a notification system":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Designing a distributed file storage system":
    "https://www.geeksforgeeks.org/system-design/system-design-netflix-a-complete-architecture/",
  "Designing an e-commerce checkout system":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Designing a video streaming service":
    "https://www.geeksforgeeks.org/system-design/capacity-estimation-in-systems-design/",
  "Designing a web crawler":
    "https://www.geeksforgeeks.org/system-design/capacity-estimation-in-systems-design/",
  "Load testing and capacity estimation":
    "https://www.geeksforgeeks.org/system-design/fault-tolerance-in-system-design/",
  "Back-of-envelope estimation techniques":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Fault tolerance and redundancy":
    "https://www.geeksforgeeks.org/cloud-computing/what-is-data-backup-and-disaster-recovery/",
  "Circuit breaker pattern":
    "https://www.geeksforgeeks.org/system-design/distributed-tracing-system-design/",
  "Disaster recovery and failover":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Monitoring, logging and alerting":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "API design best practices (REST/GraphQL)":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Data replication strategies (leader-follower, multi-leader)":
    "https://www.geeksforgeeks.org/system-design/types-of-database-replication-system-design/",
  "Zookeeper and distributed coordination":
    "https://www.geeksforgeeks.org/system-design/system-design-tutorial/",
  "Trade-offs in distributed systems":
    "https://www.geeksforgeeks.org/system-design/design-issues-of-distributed-system/",
};
