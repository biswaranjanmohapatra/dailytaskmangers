/**
 * Cybersecurity topics, grouped into modules. Item ids come from the row order and carry saved
 * progress, so add new topics at the end of the list; never reorder or remove rows.
 * Each URL must be listed in cybersecurity-pages.ts (tests/cybersecurity.test.ts checks this).
 */

const GFG = "https://www.geeksforgeeks.org";
const u = (path: string) => `${GFG}${path}`;

/** [module, topic, GeeksforGeeks URL] */
export const CYBERSECURITY_ROWS: readonly [string, string, string][] = [
  ["Fundamentals", "Introduction to cyber security", u("/cybersecurity/what-is-cyber-security/")],
  ["Fundamentals", "History of cyber security", u("/cybersecurity/history-of-cyber-security/")],
  ["Fundamentals", "CIA triad", u("/cybersecurity/the-cia-triad-in-cryptography/")],
  ["Fundamentals", "Elements of cybersecurity", u("/computer-networks/elements-of-cybersecurity/")],
  [
    "Fundamentals",
    "Cyber security vs information security",
    u("/computer-networks/difference-between-cyber-security-and-information-security/"),
  ],
  [
    "Fundamentals",
    "Cybersecurity vs network security vs information security",
    u("/ethical-hacking/cybersecurity-vs-network-security-vs-information-security/"),
  ],
  [
    "Fundamentals",
    "Threat vs attack",
    u("/computer-networks/difference-between-threat-and-attack/"),
  ],
  [
    "Fundamentals",
    "Threats to information security",
    u("/ethical-hacking/threats-to-information-security/"),
  ],
  ["Fundamentals", "Threat modelling", u("/computer-networks/threat-modelling/")],
  [
    "Fundamentals",
    "Security architecture",
    u("/computer-networks/security-architecture-types-elements-framework-and-benefits/"),
  ],
  ["Cyber Attacks", "Types of cyber attacks", u("/cybersecurity/types-of-cyber-attacks/")],
  [
    "Cyber Attacks",
    "Active and passive attacks",
    u("/ethical-hacking/active-and-passive-attacks-in-information-security/"),
  ],
  [
    "Cyber Attacks",
    "Social engineering",
    u("/cybersecurity/social-engineering-the-art-of-virtual-exploitation/"),
  ],
  [
    "Cyber Attacks",
    "Preventing social engineering attacks",
    u("/ethical-hacking/how-to-avoid-social-engineering-attacks-in-cyber-security/"),
  ],
  [
    "Cyber Attacks",
    "Types of phishing attacks",
    u("/ethical-hacking/types-of-phishing-attacks-and-how-to-identify-them/"),
  ],
  [
    "Cyber Attacks",
    "Phishing vs pharming",
    u("/computer-networks/difference-between-phishing-and-pharming/"),
  ],
  ["Cyber Attacks", "Types of email attacks", u("/computer-networks/types-of-email-attacks/")],
  [
    "Cyber Attacks",
    "Denial of service and prevention",
    u("/computer-networks/deniel-service-prevention/"),
  ],
  [
    "Cyber Attacks",
    "Distributed denial of service (DDoS)",
    u("/computer-networks/denial-of-service-ddos-attack/"),
  ],
  [
    "Cyber Attacks",
    "Preventing man-in-the-middle attacks",
    u("/blogs/how-to-prevent-man-in-the-middle-attack/"),
  ],
  [
    "Cyber Attacks",
    "ARP spoofing and ARP poisoning",
    u("/computer-networks/arp-spoofing-and-arp-poisoning/"),
  ],
  ["Cyber Attacks", "IP spoofing", u("/computer-networks/ip-spoofing/")],
  [
    "Cyber Attacks",
    "Preventing DNS poisoning and spoofing",
    u("/ethical-hacking/how-to-prevent-dns-poisoning-and-spoofing/"),
  ],
  [
    "Cyber Attacks",
    "Eavesdropping attack",
    u("/computer-networks/what-is-an-eavesdropping-attack/"),
  ],
  [
    "Cyber Attacks",
    "Zero-day exploit",
    u("/ethical-hacking/zero-day-exploit-cyber-security-attack/"),
  ],
  [
    "Cyber Attacks",
    "Mobile security threats",
    u("/computer-networks/cyber-crime-mobile-security-threats/"),
  ],
  ["Malware", "Malware and its types", u("/ethical-hacking/malware-and-its-types/")],
  [
    "Malware",
    "Virus vs worm vs Trojan horse",
    u("/computer-networks/difference-between-virus-worm-and-trojan-horse/"),
  ],
  ["Malware", "Computer worm", u("/ethical-hacking/what-is-computer-worm/")],
  ["Malware", "Trojan horse", u("/computer-networks/trojan-horse-in-information-security/")],
  [
    "Malware",
    "Ransomware: how it works and prevention",
    u("/computer-networks/ransomware-explained-how-it-works-and-how-to-prevent-it/"),
  ],
  ["Malware", "Spyware", u("/ethical-hacking/what-is-spyware-in-cyber-security/")],
  ["Malware", "Botnets", u("/computer-networks/introduction-of-botnet-in-computer-networks/")],
  [
    "Malware",
    "Introduction to malware analysis",
    u("/software-engineering/introduction-to-malware-analysis/"),
  ],
  [
    "Cryptography",
    "Introduction to cryptography",
    u("/computer-networks/cryptography-introduction/"),
  ],
  [
    "Cryptography",
    "Cryptography and its types",
    u("/computer-networks/cryptography-and-its-types/"),
  ],
  ["Cryptography", "Caesar cipher", u("/ethical-hacking/caesar-cipher-in-cryptography/")],
  [
    "Cryptography",
    "Symmetric key cryptography",
    u("/computer-networks/symmetric-key-cryptography/"),
  ],
  [
    "Cryptography",
    "Asymmetric key cryptography",
    u("/computer-networks/asymmetric-key-cryptography/"),
  ],
  [
    "Cryptography",
    "Symmetric vs asymmetric encryption",
    u("/computer-networks/difference-between-symmetric-and-asymmetric-key-encryption/"),
  ],
  [
    "Cryptography",
    "Data Encryption Standard (DES)",
    u("/computer-networks/data-encryption-standard-des-set-1/"),
  ],
  [
    "Cryptography",
    "Advanced Encryption Standard (AES)",
    u("/computer-networks/advanced-encryption-standard-aes/"),
  ],
  ["Cryptography", "RSA algorithm", u("/computer-networks/rsa-algorithm-cryptography/")],
  [
    "Cryptography",
    "Diffie-Hellman key exchange",
    u("/computer-networks/implementation-diffie-hellman-algorithm/"),
  ],
  [
    "Cryptography",
    "Elliptic curve cryptography",
    u("/ethical-hacking/blockchain-elliptic-curve-cryptography/"),
  ],
  ["Cryptography", "Cryptographic hash functions", u("/dsa/cryptography-hash-functions/")],
  ["Cryptography", "MD5 algorithm", u("/computer-networks/what-is-the-md5-algorithm/")],
  ["Cryptography", "SHA-256 and SHA-3", u("/computer-networks/sha-256-and-sha-3/")],
  [
    "Cryptography",
    "Encryption vs hashing vs salting",
    u("/computer-networks/encryption-vs-hashing-vs-salting/"),
  ],
  [
    "Cryptography",
    "Digital signatures and certificates",
    u("/computer-networks/digital-signatures-certificates/"),
  ],
  [
    "Cryptography",
    "Public key infrastructure (PKI)",
    u("/computer-networks/public-key-infrastructure/"),
  ],
  [
    "Network Security",
    "Introduction to firewalls",
    u("/computer-networks/introduction-of-firewall-in-computer-network/"),
  ],
  [
    "Network Security",
    "Types of network firewall",
    u("/computer-networks/types-of-network-firewall/"),
  ],
  [
    "Network Security",
    "Intrusion detection system (IDS)",
    u("/ethical-hacking/intrusion-detection-system-ids/"),
  ],
  [
    "Network Security",
    "Intrusion prevention system (IPS)",
    u("/ethical-hacking/intrusion-prevention-system-ips/"),
  ],
  [
    "Network Security",
    "IDS vs IPS",
    u("/ethical-hacking/intrusion-detection-systems-ids-vs-intrusion-prevention-systems-ips/"),
  ],
  [
    "Network Security",
    "Intruders in network security",
    u("/computer-networks/intruders-in-network-security/"),
  ],
  [
    "Network Security",
    "Internet security protocols",
    u("/computer-networks/types-of-internet-security-protocols/"),
  ],
  ["Network Security", "IP security (IPSec)", u("/computer-networks/ip-security-ipsec/")],
  ["Network Security", "IPSec vs SSL", u("/computer-networks/difference-between-ipsec-and-ssl/")],
  [
    "Network Security",
    "TLS handshake",
    u("/computer-networks/transport-layer-security-tls-handshake/"),
  ],
  ["Network Security", "HTTPS", u("/html/explain-working-of-https/")],
  [
    "Network Security",
    "Wi-Fi Protected Access (WPA)",
    u("/computer-networks/wifi-protected-access-wpa/"),
  ],
  ["Network Security", "WPA3 vs WPA2", u("/computer-networks/what-is-wpa3-vs-wpa2/")],
  ["Network Security", "Email security", u("/ethical-hacking/what-is-email-security/")],
  [
    "Web Application Security",
    "Web security considerations",
    u("/ethical-hacking/web-security-considerations/"),
  ],
  [
    "Web Application Security",
    "OWASP Top 10 vulnerabilities",
    u("/ethical-hacking/owasp-top-10-vulnerabilities-and-preventions/"),
  ],
  ["Web Application Security", "SQL injection", u("/sql/sql-injection/")],
  [
    "Web Application Security",
    "Cross-site scripting (XSS)",
    u("/ethical-hacking/what-is-cross-site-scripting-xss/"),
  ],
  [
    "Web Application Security",
    "Stored vs reflected XSS",
    u(
      "/computer-networks/difference-between-stored-cross-site-scripting-and-reflected-cross-site-scripting/",
    ),
  ],
  [
    "Web Application Security",
    "Cross-site request forgery (CSRF)",
    u("/computer-networks/what-is-cross-site-request-forgery-csrf/"),
  ],
  [
    "Web Application Security",
    "XSS vs CSRF",
    u("/computer-networks/difference-between-xss-and-csrf/"),
  ],
  ["Web Application Security", "Session hijacking", u("/ethical-hacking/session-hijacking/")],
  [
    "Web Application Security",
    "Session fixation attack",
    u("/ethical-hacking/session-fixation-attack/"),
  ],
  [
    "Web Application Security",
    "Security misconfiguration",
    u("/ethical-hacking/security-misconfiguration-in-owasp-top-10/"),
  ],
  [
    "Web Application Security",
    "Insecure design",
    u("/ethical-hacking/insecure-design-in-owasp-top-10/"),
  ],
  ["Web Application Security", "Secure coding", u("/blogs/secure-coding-what-is-it-all-about/")],
  ["Web Application Security", "Database security", u("/dbms/database-security/")],
  [
    "Identity and Access",
    "Authentication",
    u("/computer-networks/authentication-in-computer-network/"),
  ],
  [
    "Identity and Access",
    "Authentication vs authorization",
    u("/computer-networks/difference-between-authentication-and-authorization/"),
  ],
  [
    "Identity and Access",
    "Access control and its types",
    u("/ethical-hacking/access-control-and-its-types/"),
  ],
  [
    "Identity and Access",
    "Multi-factor authentication (MFA)",
    u("/computer-networks/multifactor-authentication/"),
  ],
  [
    "Identity and Access",
    "Session-based authentication vs JWT",
    u("/system-design/session-based-authentication-vs-json-web-tokens-jwts-in-system-design/"),
  ],
  ["Identity and Access", "OAuth vs OpenID Connect", u("/websites-apps/oauth-vs-openid-connect/")],
  [
    "Identity and Access",
    "API authentication",
    u("/ethical-hacking/what-is-api-authentication-definition-and-working/"),
  ],
  ["Identity and Access", "Kerberos", u("/computer-networks/kerberos/")],
  [
    "Identity and Access",
    "Identity and access management (IAM)",
    u("/computer-networks/identity-and-access-management-iam-in-cyber-security-roles/"),
  ],
  [
    "Identity and Access",
    "Password attacks",
    u("/cybersecurity/introduction-to-password-attacks-ethical-hacking/"),
  ],
  ["Identity and Access", "Brute force attack", u("/computer-networks/brute-force-attack/")],
  ["Identity and Access", "Zero trust security model", u("/ethical-hacking/zero-security-model/")],
  [
    "Ethical Hacking",
    "Introduction to ethical hacking",
    u("/ethical-hacking/introduction-to-ethical-hacking/"),
  ],
  ["Ethical Hacking", "Cyber kill chain", u("/ethical-hacking/cyber-kill-chain/")],
  ["Ethical Hacking", "Reconnaissance", u("/ethical-hacking/art-of-reconnaissance/")],
  [
    "Ethical Hacking",
    "Types of footprinting",
    u("/ethical-hacking/types-of-footprinting-in-ethical-hacking/"),
  ],
  [
    "Ethical Hacking",
    "Types of enumeration",
    u("/computer-networks/types-of-enumeration-in-cyber-security/"),
  ],
  ["Ethical Hacking", "Port scanning attack", u("/ethical-hacking/port-scanning-attack/")],
  [
    "Ethical Hacking",
    "Footprinting with Nmap",
    u("/linux-unix/footprinting-with-nmap-in-kali-linux/"),
  ],
  ["Ethical Hacking", "Introduction to Wireshark", u("/ethical-hacking/intro-to-wireshark/")],
  [
    "Ethical Hacking",
    "Vulnerability scanning",
    u("/software-testing/what-is-vulnerability-scanning-in-security-testing/"),
  ],
  [
    "Ethical Hacking",
    "Penetration testing vs ethical hacking",
    u("/computer-networks/difference-between-penetration-testing-and-ethical-hacking/"),
  ],
  [
    "Ethical Hacking",
    "Penetration testing vs vulnerability assessment",
    u("/computer-networks/differences-between-penetration-testing-and-vulnerability-assessments/"),
  ],
  ["Cyber Crime, Forensics and Response", "Cyber crime", u("/cybersecurity/cyber-crime/")],
  [
    "Cyber Crime, Forensics and Response",
    "Information security and cyber laws",
    u("/ethical-hacking/information-security-and-cyber-laws/"),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "Introduction to computer forensics",
    u("/cybersecurity/introduction-of-computer-forensics/"),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "Types of computer forensics",
    u("/computer-networks/types-of-computer-forensics/"),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "Incident management",
    u("/cybersecurity/incident-management-in-cyber-security/"),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "IAM vs SIEM",
    u(
      "/devops/identity-and-access-management-iam-vs-security-information-and-event-management-siem/",
    ),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "Data backup and disaster recovery",
    u("/cloud-computing/what-is-data-backup-and-disaster-recovery/"),
  ],
  [
    "Cyber Crime, Forensics and Response",
    "Cloud computing security",
    u("/software-engineering/cloud-computing-security/"),
  ],
  ["Career and Interview", "Cybersecurity roadmap", u("/cybersecurity/cybersecurity-roadmap/")],
  [
    "Career and Interview",
    "Cybersecurity certifications",
    u("/cybersecurity/best-cybersecurity-certifications/"),
  ],
  [
    "Career and Interview",
    "Cyber security interview questions",
    u("/cybersecurity/cyber-security-interview-questions/"),
  ],
];
