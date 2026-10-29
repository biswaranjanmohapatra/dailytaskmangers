import { defineSubject, g, t } from "./define";

/**
 * Computer Networks topics, in dependency order. Every GeeksforGeeks path must be present in
 * `verified-links.ts`; anything else falls back to the verified subject landing page and is
 * labelled as such in the UI (for example Wireshark and SSH, which have no verified page).
 */
export const CN = defineSubject(
  "cn",
  {
    url: "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/",
    label: "GeeksforGeeks Computer Network Tutorial",
  },
  [
    // ── Phase 1 · Foundations ──────────────────────────────────────────────────
    t("fundamentals", "Network fundamentals, topologies and network types", "Network fundamentals", "B", 1, 30, [], "/computer-networks/basics-computer-networking/", [
      g("/computer-networks/network-devices-hub-repeater-bridge-switch-router-gateways/"),
    ]),
    t("network-types", "Network fundamentals, topologies and network types", "Types of networks", "B", 1, 25, ["cn.fundamentals"], "/computer-networks/types-of-computer-networks/"),
    t("topologies", "Network fundamentals, topologies and network types", "Network topologies", "B", 1, 25, ["cn.fundamentals"], "/computer-networks/network-topology/"),
    t("osi-model", "OSI and TCP/IP models", "OSI model", "B", 1, 35, ["cn.fundamentals"], "/computer-networks/open-systems-interconnection-model-osi/"),
    t("tcp-ip-model", "OSI and TCP/IP models", "TCP/IP model", "B", 1, 30, ["cn.osi-model"], "/computer-networks/tcp-ip-model/", [
      g("/computer-networks/difference-between-osi-model-and-tcp-ip-model/"),
    ]),
    t("encapsulation", "Encapsulation and decapsulation", "Encapsulation and decapsulation", "B", 1, 25, ["cn.tcp-ip-model"], "/computer-networks/how-data-encapsulation-de-encapsulation-works/", [
      g("/computer-networks/what-is-data-encapsulation-and-de-encapsulation-in-networking/"),
    ]),

    // ── Phase 2 · Networking fundamentals ──────────────────────────────────────
    t("switching", "Circuit and packet switching", "Circuit and packet switching", "B", 2, 30, ["cn.fundamentals"], "/computer-networks/what-is-switching/"),
    t("performance", "Bandwidth, throughput, latency and jitter", "Bandwidth, throughput, latency and jitter", "I", 2, 35, ["cn.switching"], "/computer-networks/difference-between-network-congestion-and-network-latency/", [
      g("/computer-networks/latency-vs-jitter-in-computer-networks/"),
      g("/computer-networks/delays-in-computer-network/"),
    ]),
    t("physical-layer", "Physical layer and transmission media", "Physical layer and transmission media", "B", 2, 30, ["cn.osi-model"], "/computer-networks/physical-layer-in-osi-model/", [
      g("/computer-networks/types-transmission-media/"),
    ]),
    t("multiplexing", "Multiplexing", "FDM, TDM and WDM", "I", 2, 30, ["cn.physical-layer"], "/computer-networks/types-of-multiplexing-in-data-communications/", [
      g("/computer-networks/multiplexing-channel-sharing-in-computer-network/"),
    ]),
    t("error-detection", "Error detection, parity, checksum and CRC", "Parity, checksum and CRC", "I", 2, 40, ["cn.physical-layer"], "/computer-networks/error-detection-in-computer-networks/", [
      g("/computer-networks/error-correction-in-computer-networks/"),
    ]),
    t("framing", "Framing and MAC addresses", "Framing in the data link layer", "I", 2, 25, ["cn.error-detection"], "/computer-networks/framing-in-data-link-layer/", [
      g("/computer-networks/data-link-layer/"),
    ]),
    t("mac-address", "Framing and MAC addresses", "MAC addresses", "B", 2, 25, ["cn.framing"], "/computer-networks/mac-address-in-computer-network/"),
    t("ethernet", "Ethernet, switches and VLANs", "Ethernet and frame format", "I", 2, 30, ["cn.mac-address"], "/computer-networks/ethernet-frame-format/"),
    t("switches", "Ethernet, switches and VLANs", "Switches and the MAC address table", "I", 2, 30, ["cn.ethernet"], "/computer-networks/what-is-mac-address-table/"),
    t("vlans", "Ethernet, switches and VLANs", "VLANs", "I", 2, 30, ["cn.switches"], "/computer-networks/virtual-lan-vlan/"),
    t("arp", "ARP and DHCP", "ARP", "I", 2, 25, ["cn.mac-address"], "/computer-networks/arp-protocol/"),
    t("dhcp", "ARP and DHCP", "DHCP", "I", 2, 25, ["cn.arp"], "/computer-networks/dynamic-host-configuration-protocol-dhcp/"),

    // ── Phase 3 · Addressing and routing ───────────────────────────────────────
    t("network-layer", "IPv4 addressing and subnetting", "The network layer", "I", 3, 30, ["cn.osi-model"], "/computer-networks/network-layer-in-osi-model/"),
    t("ipv4-addressing", "IPv4 addressing and subnetting", "IPv4 addressing (classful)", "I", 3, 35, ["cn.network-layer"], "/computer-networks/introduction-of-classful-ip-addressing/", [
      g("/computer-networks/introduction-and-ipv4-datagram-header/"),
    ]),
    t("subnetting", "IPv4 addressing and subnetting", "Subnetting and subnet masks", "A", 3, 45, ["cn.ipv4-addressing"], "/computer-networks/introduction-to-subnetting/", [
      g("/computer-networks/role-of-subnet-mask/"),
      g("/computer-networks/how-to-calculate-number-of-host-in-a-subnet/"),
    ], "Practice"),
    t("cidr-vlsm", "CIDR and IPv6", "CIDR and VLSM", "A", 3, 40, ["cn.subnetting"], "/computer-networks/ip-addressing-classless-addressing/", [
      g("/computer-networks/introduction-of-variable-length-subnet-mask-vlsm/"),
    ]),
    t("ipv6", "CIDR and IPv6", "IPv4 vs IPv6", "I", 3, 30, ["cn.ipv4-addressing"], "/computer-networks/differences-between-ipv4-and-ipv6/"),
    t("routing", "Routing and forwarding", "Routing and forwarding", "I", 3, 30, ["cn.network-layer"], "/computer-networks/what-is-routing/", [
      g("/computer-networks/difference-between-static-and-dynamic-routing/"),
    ]),
    t("distance-vector", "Distance-vector and link-state routing", "Distance-vector routing", "A", 3, 35, ["cn.routing"], "/computer-networks/distance-vector-routing-dvr-protocol/"),
    t("link-state", "Distance-vector and link-state routing", "Link-state routing", "A", 3, 35, ["cn.routing"], "/computer-networks/unicast-routing-link-state-routing/"),
    t("rip-ospf", "RIP, OSPF and BGP fundamentals", "RIP and OSPF", "A", 3, 35, ["cn.distance-vector", "cn.link-state"], "/computer-networks/routing-information-protocol-rip/", [
      g("/computer-networks/open-shortest-path-first-ospf-protocol-states/"),
    ]),
    t("bgp", "RIP, OSPF and BGP fundamentals", "BGP", "A", 3, 30, ["cn.rip-ospf"], "/computer-networks/border-gateway-protocol-bgp/"),
    t("icmp-nat", "ICMP and NAT", "ICMP", "I", 3, 25, ["cn.network-layer"], "/computer-networks/internet-control-message-protocol-icmp/"),
    t("nat", "ICMP and NAT", "NAT", "I", 3, 30, ["cn.ipv4-addressing"], "/computer-networks/network-address-translation-nat/"),

    // ── Phase 4 · Transport and application layer ──────────────────────────────
    t("transport-layer", "Ports and sockets", "Transport layer, ports and sockets", "I", 4, 35, ["cn.network-layer"], "/computer-networks/transport-layer-in-osi-model/", [
      g("/system-design/client-server-model/"),
    ]),
    t("tcp", "TCP and UDP", "TCP", "I", 4, 35, ["cn.transport-layer"], "/computer-networks/what-is-transmission-control-protocol-tcp/"),
    t("udp", "TCP and UDP", "UDP and TCP vs UDP", "I", 4, 30, ["cn.transport-layer"], "/computer-networks/user-datagram-protocol-udp/", [
      g("/computer-networks/differences-between-tcp-and-udp/"),
    ]),
    t("tcp-handshake", "TCP handshake and connection termination", "Three-way handshake", "I", 4, 30, ["cn.tcp"], "/computer-networks/tcp-3-way-handshake-process/", [
      g("/computer-networks/tcp-connection-establishment/"),
    ]),
    t("tcp-termination", "TCP handshake and connection termination", "Connection termination", "I", 4, 25, ["cn.tcp-handshake"], "/computer-networks/tcp-connection-termination/"),
    t("flow-control", "Reliability, flow control and congestion control", "Flow control and sliding window", "A", 4, 40, ["cn.tcp"], "/computer-networks/flow-control-in-data-link-layer/", [
      g("/computer-networks/stop-and-wait-arq/"),
      g("/computer-networks/sliding-window-protocol-set-2-receiver-side/"),
    ]),
    t("congestion-control", "Reliability, flow control and congestion control", "Congestion control", "A", 4, 40, ["cn.flow-control"], "/computer-networks/congestion-control-in-computer-networks/", [
      g("/computer-networks/congestion-control-techniques-in-computer-networks/"),
    ]),
    t("dns", "DNS, HTTP and HTTPS", "DNS", "I", 4, 30, ["cn.transport-layer"], "/computer-networks/domain-name-system-dns-in-application-layer/"),
    t("http", "DNS, HTTP and HTTPS", "HTTP", "I", 4, 30, ["cn.tcp"], "/html/what-is-http/"),
    t("https", "DNS, HTTP and HTTPS", "HTTPS", "I", 4, 30, ["cn.http"], "/html/explain-working-of-https/"),
    t("email-protocols", "SMTP, IMAP and POP3", "SMTP, IMAP and POP3", "I", 4, 35, ["cn.tcp"], "/computer-networks/simple-mail-transfer-protocol-smtp/", [
      g("/computer-networks/internet-message-access-protocol-imap/"),
      g("/computer-networks/what-is-pop3-post-office-protocol-version-3/"),
    ]),
    t("ftp-sftp", "SSH and FTP/SFTP fundamentals", "FTP", "I", 4, 25, ["cn.tcp"], "/computer-networks/file-transfer-protocol-ftp-in-application-layer/"),
    t("ssh", "SSH and FTP/SFTP fundamentals", "SSH and SFTP", "I", 4, 25, ["cn.ftp-sftp"], "/computer-networks/introduction-to-ssh-secure-shell-keys/"),
    t("tls", "TLS, firewalls and VPNs", "SSL/TLS", "A", 4, 30, ["cn.https"], "/computer-networks/secure-socket-layer-ssl/"),
    t("firewalls", "TLS, firewalls and VPNs", "Firewalls", "I", 4, 25, ["cn.network-layer"], "/computer-networks/introduction-of-firewall-in-computer-network/"),
    t("vpn", "TLS, firewalls and VPNs", "VPNs", "I", 4, 25, ["cn.tls"], "/computer-networks/what-is-vpn-how-it-works-types-of-vpn/"),
    t("troubleshooting", "Network troubleshooting", "Diagnosing a slow network", "I", 4, 30, ["cn.performance"], "/computer-networks/steps-to-diagnose-and-resolve-a-slow-network/"),
    t("ping-traceroute", "Ping, traceroute and Wireshark", "ping and traceroute", "I", 4, 30, ["cn.icmp-nat"], "/linux-unix/ping-command-in-linux-with-examples/", [
      g("/linux-unix/traceroute-command-in-linux-with-examples/"),
    ], "Practice"),
    t("wireshark", "Ping, traceroute and Wireshark", "Packet sniffing and analysis", "I", 4, 30, ["cn.ping-traceroute"], "/computer-networks/introduction-to-sniffers/", [], "Practice"),

    // ── Phase 5 · Interview preparation ────────────────────────────────────────
    t("interview-questions", "Common interview questions", "Computer networks interview questions", "I", 5, 45, ["cn.tcp-termination", "cn.dns", "cn.subnetting"], "/computer-networks/commonly-asked-computer-networks-interview-questions-set-1/", [
      g("/blogs/networking-interview-questions/", "Interview"),
      g("/blogs/top-50-tcp-ip-interview-questions-and-answers/", "Interview"),
    ], "Interview"),
  ],
);
