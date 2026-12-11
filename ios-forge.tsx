import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Terminal,
  Search,
  Star,
  Clock,
  Shield,
  Network,
  Route,
  Globe,
  Lock,
  Copy,
  Check,
  Download,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Command,
  Sliders,
  Code2,
  FolderTree,
  ArrowUpRight,
  X,
  Sparkles,
  FileCode2,
  Undo2,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  CopyPlus,
  Hash,
  Cloud,
  Calculator,
  Info,
  Cable,
  BookOpen,
  CornerDownLeft,
  Zap,
  Server,
  ShieldCheck,
  Radio,
  KeyRound,
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

type CategoryId =
  | 'acls'
  | 'vlans'
  | 'interfaces'
  | 'routing'
  | 'nat'
  | 'security'
  | 'ipv6'
  | 'stp'
  | 'hsrp_dhcp'
  | 'mgmt_aaa';

interface ValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  hint?: string;
}

interface GeneratedCLI {
  config: string[];
  verification: string[];
  rollback: string[];
}

interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

interface TemplateNavItem {
  id: string;
  categoryId: CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  builder:
    | 'acl'
    | 'vlan'
    | 'l3'
    | 'routing'
    | 'nat'
    | 'security'
    | 'ipv6'
    | 'stp'
    | 'hsrp_dhcp'
    | 'mgmt_aaa';
  vlanTab?: VlanTabId;
  routingTab?: RoutingTabId;
  natTab?: NatTabId;
  ipv6Tab?: Ipv6TabId;
  stpTab?: StpTabId;
  hsrpDhcpTab?: HsrpDhcpTabId;
  mgmtAaaTab?: MgmtAaaTabId;
  aclPreset?: 'dmz' | 'vty';
  l3Preset?: 'routed' | 'svi';
}

interface CLICommandItem {
  command: string;
  mode: '#' | '(config)#' | '(config-if)#' | '(config-ext-nacl)#' | '(config-router)#' | '(config-line)#';
  syntax: string;
  description: string;
  templateId?: string;
}

// --- Network Target Types ---
type AddrMode = 'any' | 'host' | 'subnet';

interface NetworkTarget {
  mode: AddrMode;
  ip: string;
  cidrOrWildcard: string;
}

// --- ACL Builder Types ---
type AclKind = 'standard' | 'extended';
type AclAction = 'permit' | 'deny';
type AclProtocol = 'ip' | 'tcp' | 'udp' | 'icmp' | 'ospf' | 'eigrp';
type PortOperator = '' | 'eq' | 'neq' | 'gt' | 'lt' | 'range';

interface AclPortConfig {
  operator: PortOperator;
  port1: string;
  port2: string;
}

interface AclRule {
  id: string;
  seq: string;
  remark: string;
  action: AclAction;
  protocol: AclProtocol;
  src: NetworkTarget;
  dst: NetworkTarget;
  dstPort: AclPortConfig;
  showSrcPort: boolean;
  srcPort: AclPortConfig;
  established: boolean;
  log: boolean;
}

interface AclState {
  kind: AclKind;
  isNamed: boolean;
  identifier: string;
  useSeqNumbers: boolean;
  rules: AclRule[];
  applyToInterface: boolean;
  iface: string;
  direction: 'in' | 'out';
}

// --- VLANs & Switchports Types ---
type VlanTabId = 'create' | 'access' | 'trunk' | 'etherchannel';
type AllowedVlanMode = 'all' | 'set' | 'add' | 'remove' | 'except';
type ChannelMode = 'active' | 'passive' | 'desirable' | 'auto' | 'on';

interface VlanSuiteState {
  activeTab: VlanTabId;
  // Tab A: Create VLAN(s)
  createIds: string;
  createName: string;
  createStateActive: boolean;
  // Tab B: Access Port
  accessIface: string;
  accessIsRange: boolean;
  accessDesc: string;
  accessVlan: string;
  accessVoiceVlan: string;
  accessPortfast: boolean;
  accessBpduguard: boolean;
  accessPortSecEnabled: boolean;
  accessPortSecMax: string;
  accessPortSecViolation: 'shutdown' | 'restrict' | 'protect';
  accessPortSecSticky: boolean;
  // Tab C: Trunk Port
  trunkIface: string;
  trunkIsRange: boolean;
  trunkDesc: string;
  trunkDot1q: boolean;
  trunkNonegotiate: boolean;
  trunkAllowedMode: AllowedVlanMode;
  trunkAllowedList: string;
  trunkNativeVlan: string;
  // Tab D: EtherChannel
  ecMembers: string;
  ecId: string;
  ecMode: ChannelMode;
  ecPortType: 'trunk' | 'access';
  ecTrunkDot1q: boolean;
  ecTrunkAllowedMode: AllowedVlanMode;
  ecTrunkAllowedList: string;
  ecTrunkNativeVlan: string;
  ecAccessVlan: string;
  ecAccessVoiceVlan: string;
  ecAccessPortfast: boolean;
}

// --- Layer 3 Interfaces & SVI Types ---
interface L3InterfaceState {
  iface: string;
  noSwitchport: boolean;
  description: string;
  noShutdown: boolean;
  primaryIp: string;
  primaryPrefix: string;
  useSecondary: boolean;
  secondaryIp: string;
  secondaryPrefix: string;
  helpers: { id: string; ip: string }[];
}

// --- Routing Suite Types (Category 4) ---
type RoutingTabId = 'static' | 'ospf' | 'ospfv3' | 'eigrp' | 'bgp';
type OspfSubTabId = 'global' | 'interface';
type OspfNetType = '' | 'broadcast' | 'point-to-point' | 'non-broadcast' | 'point-to-multipoint';

interface StaticRouteEntry {
  id: string;
  destination: string;
  nextHop: string;
  exitIface: string;
  ad: string;
  name: string;
}

interface OspfNetworkEntry {
  id: string;
  cidr: string;
  area: string;
}

interface OspfInterfaceEntry {
  id: string;
  enabled: boolean;
  iface: string;
  bindProcess: boolean;
  useGlobalPid: boolean;
  customPid: string;
  area: string;
  networkType: OspfNetType;
  priority: string;
  cost: string;
  helloInterval: string;
  deadInterval: string;
  md5Enabled: boolean;
  md5KeyId: string;
  md5Secret: string;
}

interface Ospfv3InterfaceEntry {
  id: string;
  iface: string;
  area: string;
  ipv6Enable: boolean;
  pointToPoint: boolean;
  cost: string;
  priority: string;
}

interface EigrpNetworkEntry {
  id: string;
  cidr: string;
}

interface BgpNeighborEntry {
  id: string;
  ip: string;
  remoteAs: string;
  description: string;
  useUpdateSource: boolean;
  updateSourceIface: string;
  nextHopSelf: boolean;
  useEbgpMultihop: boolean;
  ebgpMultihopTtl: string;
}

interface BgpNetworkEntry {
  id: string;
  cidr: string;
}

interface RoutingSuiteState {
  activeTab: RoutingTabId;
  // Tab 1: Static & Default Routes
  staticRoutes: StaticRouteEntry[];
  // Tab 2: OSPFv2 (Dual-Mode)
  ospfSubTab: OspfSubTabId;
  ospfIncludeGlobal: boolean;
  ospfPid: string;
  ospfRouterId: string;
  ospfPassiveDefault: boolean;
  ospfPassiveExceptions: { id: string; iface: string }[];
  ospfPassiveSpecific: { id: string; iface: string }[];
  ospfDefaultOriginate: boolean;
  ospfDefaultOriginateAlways: boolean;
  ospfRefBandwidth: string;
  ospfLogAdjDetail: boolean;
  ospfNetworks: OspfNetworkEntry[];
  ospfInterfaces: OspfInterfaceEntry[];
  // Tab 3: OSPFv3 (IPv6)
  ospfv3Pid: string;
  ospfv3RouterId: string;
  ospfv3PassiveDefault: boolean;
  ospfv3PassiveExceptions: { id: string; iface: string }[];
  ospfv3RefBandwidth: string;
  ospfv3Interfaces: Ospfv3InterfaceEntry[];
  // Tab 4: EIGRP (Classic & Named)
  eigrpMode: 'classic' | 'named';
  eigrpInstanceName: string;
  eigrpAsn: string;
  eigrpRouterId: string;
  eigrpNoAutoSummary: boolean;
  eigrpNetworks: EigrpNetworkEntry[];
  eigrpPassiveDefault: boolean;
  eigrpPassiveExceptions: { id: string; iface: string }[];
  eigrpPassiveSpecific: { id: string; iface: string }[];
  eigrpStubEnabled: boolean;
  eigrpStubConnected: boolean;
  eigrpStubSummary: boolean;
  eigrpStubStatic: boolean;
  eigrpStubRedistributed: boolean;
  eigrpStubReceiveOnly: boolean;
  // Tab 5: BGP
  bgpLocalAs: string;
  bgpRouterId: string;
  bgpLogNeighborChanges: boolean;
  bgpNeighbors: BgpNeighborEntry[];
  bgpNetworks: BgpNetworkEntry[];
}

// --- NAT / PAT Suite Types (Category 5) ---
type NatTabId = 'pat' | 'static';

interface StaticNatRule {
  id: string;
  mode: '1to1' | 'port-forward';
  protocol: 'tcp' | 'udp';
  localIp: string;
  localPort: string;
  globalIp: string;
  globalPort: string;
  extendable: boolean;
}

interface NatSuiteState {
  activeTab: NatTabId;
  // Tab A: PAT (NAT Overload)
  patInsideIfaces: { id: string; iface: string }[];
  patOutsideIface: string;
  patAclNamed: boolean;
  patAclId: string;
  patSubnets: { id: string; cidr: string }[];
  // Tab B: Static 1-to-1 & Port Forwarding
  staticRules: StaticNatRule[];
  staticTagInterfaces: boolean;
  staticInsideIfaces: { id: string; iface: string }[];
  staticOutsideIface: string;
}

// --- Device Security & SSH Hardening Types (Category 6) ---
interface SecurityState {
  hostname: string;
  domainName: string;
  username: string;
  privilege: string;
  secret: string;
  useEnableSecret: boolean;
  enableSecret: string;
  rsaModulus: '2048' | '4096';
  sshVersion2: boolean;
  sshTimeoutEnabled: boolean;
  sshTimeout: string;
  sshRetriesEnabled: boolean;
  sshRetries: string;
  servicePasswordEncryption: boolean;
  noIpHttpServer: boolean;
  noIpHttpSecureServer: boolean;
  useBannerMotd: boolean;
  bannerMotd: string;
  vtyRange: '0 15' | '0 4';
  vtyLoginLocal: boolean;
  vtyTransportSsh: boolean;
  vtyUseExecTimeout: boolean;
  vtyExecMin: string;
  vtyExecSec: string;
  vtyAccessClass: string;
}

// --- Category 7: IPv6 Addressing & Static Routing ---
type Ipv6TabId = 'interface' | 'static';

interface Ipv6StaticRouteEntry {
  id: string;
  prefix: string;
  nextHop: string;
  exitIface: string;
  ad: string;
}

interface Ipv6SuiteState {
  activeTab: Ipv6TabId;
  unicastRouting: boolean;
  // Tab A: Interface IPv6
  iface: string;
  description: string;
  noShutdown: boolean;
  globalPrefix: string;
  eui64: boolean;
  useLinkLocal: boolean;
  linkLocalAddr: string;
  // Tab B: Static Routes
  routes: Ipv6StaticRouteEntry[];
}

// --- Category 8: Spanning Tree (Rapid PVST+) & Layer 2 Protection ---
type StpTabId = 'root' | 'snooping_dai' | 'discovery';

interface DiscoveryIfaceEntry {
  id: string;
  iface: string;
  cdpEnable: boolean;
  lldpTransmit: boolean;
  lldpReceive: boolean;
}

interface StpSuiteState {
  activeTab: StpTabId;
  // Tab A: STP Root Bridge
  rapidPvst: boolean;
  vlanRange: string;
  rootRole: 'primary' | 'secondary' | 'priority';
  manualPriority: string;
  portfastDefault: boolean;
  bpduguardDefault: boolean;
  // Tab B: DHCP Snooping & DAI
  enableSnooping: boolean;
  enableDai: boolean;
  untrustedVlans: string;
  noInfoOption: boolean;
  trustedIfaces: { id: string; iface: string }[];
  // Tab C: Discovery Protocols (CDP & LLDP)
  globalCdpRun: boolean;
  globalLldpRun: boolean;
  discoveryIfaces: DiscoveryIfaceEntry[];
}

// --- Category 9: HSRP & IOS DHCP Server ---
type HsrpDhcpTabId = 'hsrp' | 'dhcp';

interface HsrpTrackEntry {
  id: string;
  iface: string;
  decrement: string;
}

interface DhcpExcludedEntry {
  id: string;
  startIp: string;
  endIp: string;
}

interface HsrpDhcpSuiteState {
  activeTab: HsrpDhcpTabId;
  // Tab A: HSRP
  hsrpIface: string;
  hsrpVersion2: boolean;
  hsrpGroup: string;
  hsrpVip: string;
  hsrpPriority: string;
  hsrpPreempt: boolean;
  hsrpTrackEnabled: boolean;
  hsrpTracks: HsrpTrackEntry[];
  // Tab B: IOS DHCP Server
  dhcpExcluded: DhcpExcludedEntry[];
  dhcpPoolName: string;
  dhcpNetworkCidr: string;
  dhcpDefaultRouter: string;
  dhcpDnsServer: string;
  dhcpDomainName: string;
  dhcpLeaseInfinite: boolean;
  dhcpLeaseDays: string;
  dhcpLeaseHours: string;
  dhcpLeaseMins: string;
}

// --- Category 10: Management Services & AAA ---
type MgmtAaaTabId = 'ntp_syslog_snmp' | 'aaa';

interface MgmtAaaSuiteState {
  activeTab: MgmtAaaTabId;
  // Tab A: NTP, Syslog & SNMP
  ntpPrimary: string;
  ntpPrimaryPrefer: boolean;
  ntpSecondary: string;
  syslogHost: string;
  syslogTrap: string;
  serviceTimestamps: boolean;
  snmpMode: 'v2c' | 'v3' | 'disabled';
  snmpCommunity: string;
  snmpAccess: 'RO' | 'RW';
  snmpV3Group: string;
  snmpV3SecLevel: 'priv' | 'auth' | 'noauth';
  snmpV3User: string;
  snmpV3AuthProto: 'sha' | 'md5';
  snmpV3AuthPass: string;
  snmpV3PrivProto: 'aes 128' | 'aes 256' | 'des';
  snmpV3PrivPass: string;
  // Tab B: AAA
  aaaNewModel: boolean;
  aaaProtocol: 'tacacs' | 'radius';
  aaaServerName: string;
  aaaServerIp: string;
  aaaServerKey: string;
  aaaGroupName: string;
  aaaUseCustomGroup: boolean;
  aaaAuthLoginDefault: boolean;
  aaaAuthzExecDefault: boolean;
  aaaAcctExecDefault: boolean;
}

// ============================================================================
// 2. NETWORK CALCULATION & VALIDATION UTILITIES (networkHelpers)
// ============================================================================

const uid = () => Math.random().toString(36).slice(2, 10);

const VALID_SUBNET_MASKS = new Set([
  '0.0.0.0',
  '128.0.0.0', '192.0.0.0', '224.0.0.0', '240.0.0.0', '248.0.0.0', '252.0.0.0', '254.0.0.0', '255.0.0.0',
  '255.128.0.0', '255.192.0.0', '255.224.0.0', '255.240.0.0', '255.248.0.0', '255.252.0.0', '255.254.0.0', '255.255.0.0',
  '255.255.128.0', '255.255.192.0', '255.255.224.0', '255.255.240.0', '255.255.248.0', '255.255.252.0', '255.255.254.0', '255.255.255.0',
  '255.255.255.128', '255.255.255.192', '255.255.255.224', '255.255.255.240', '255.255.255.248', '255.255.255.252', '255.255.255.254', '255.255.255.255',
]);

interface PortEntry {
  keyword: string;
  iosKeyword?: string;
  portNum: number;
  protocol: 'TCP' | 'UDP' | 'TCP/UDP';
  desc: string;
}

const WELL_KNOWN_PORTS: PortEntry[] = [
  { keyword: 'www', iosKeyword: 'www', portNum: 80, protocol: 'TCP', desc: 'HTTP (World Wide Web)' },
  { keyword: '443', portNum: 443, protocol: 'TCP', desc: 'HTTPS (TLS/SSL)' },
  { keyword: '22', portNum: 22, protocol: 'TCP', desc: 'SSH (Secure Shell)' },
  { keyword: 'domain', iosKeyword: 'domain', portNum: 53, protocol: 'TCP/UDP', desc: 'DNS' },
  { keyword: 'telnet', iosKeyword: 'telnet', portNum: 23, protocol: 'TCP', desc: 'Telnet' },
  { keyword: 'snmp', iosKeyword: 'snmp', portNum: 161, protocol: 'UDP', desc: 'SNMP Polling' },
  { keyword: 'snmptrap', iosKeyword: 'snmptrap', portNum: 162, protocol: 'UDP', desc: 'SNMP Traps' },
  { keyword: 'syslog', iosKeyword: 'syslog', portNum: 514, protocol: 'UDP', desc: 'Syslog Logging' },
  { keyword: 'ntp', iosKeyword: 'ntp', portNum: 123, protocol: 'UDP', desc: 'Network Time Protocol' },
  { keyword: '3389', portNum: 3389, protocol: 'TCP', desc: 'RDP (Remote Desktop)' },
  { keyword: 'bgp', iosKeyword: 'bgp', portNum: 179, protocol: 'TCP', desc: 'Border Gateway Protocol' },
  { keyword: 'smtp', iosKeyword: 'smtp', portNum: 25, protocol: 'TCP', desc: 'SMTP Mail' },
  { keyword: 'ftp', iosKeyword: 'ftp', portNum: 21, protocol: 'TCP', desc: 'FTP Control' },
  { keyword: 'ftp-data', iosKeyword: 'ftp-data', portNum: 20, protocol: 'TCP', desc: 'FTP Data' },
  { keyword: 'pop3', iosKeyword: 'pop3', portNum: 110, protocol: 'TCP', desc: 'POP3 Mail' },
  { keyword: 'tftp', iosKeyword: 'tftp', portNum: 69, protocol: 'UDP', desc: 'Trivial FTP' },
  { keyword: 'bootps', iosKeyword: 'bootps', portNum: 67, protocol: 'UDP', desc: 'DHCP Server' },
  { keyword: 'bootpc', iosKeyword: 'bootpc', portNum: 68, protocol: 'UDP', desc: 'DHCP Client' },
  { keyword: 'tacacs', iosKeyword: 'tacacs', portNum: 49, protocol: 'TCP', desc: 'TACACS+ AAA' },
  { keyword: 'whois', iosKeyword: 'whois', portNum: 43, protocol: 'TCP', desc: 'WHOIS' },
];

const KNOWN_IOS_PORT_KEYWORDS = new Set(
  WELL_KNOWN_PORTS.filter((p) => p.iosKeyword).map((p) => p.iosKeyword!.toLowerCase())
);

function ipToUint32(ip: string): number {
  return ip
    .trim()
    .split('.')
    .reduce((acc, oct) => ((acc << 8) | Number(oct)) >>> 0, 0);
}

function uint32ToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export interface ParsedCIDR {
  valid: boolean;
  ip: string;
  prefix: number;
  subnetMask: string;
  wildcardMask: string;
  networkAddress: string;
  broadcastAddress: string;
  usableHosts: number;
  isHostAddress: boolean;
  isNetworkOrBroadcast: boolean;
  error?: string;
}

export const networkHelpers = {
  isValidIPv4(ip: string): boolean {
    const parts = ip.trim().split('.');
    if (parts.length !== 4) return false;
    return parts.every((part) => {
      if (!/^\d+$/.test(part)) return false;
      if (part.length > 1 && part.startsWith('0')) return false;
      const num = Number(part);
      return num >= 0 && num <= 255;
    });
  },

  cidrToMask(prefix: number): string {
    if (prefix < 0 || prefix > 32) return '255.255.255.0';
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    return uint32ToIp(mask);
  },

  maskToCidr(mask: string): number | null {
    if (!VALID_SUBNET_MASKS.has(mask.trim())) return null;
    const bin = ipToUint32(mask.trim()).toString(2).padStart(32, '0');
    return bin.split('1').length - 1;
  },

  maskToWildcard(mask: string): string {
    return mask
      .trim()
      .split('.')
      .map((o) => 255 - Number(o))
      .join('.');
  },

  wildcardToMask(wildcard: string): string {
    return wildcard
      .trim()
      .split('.')
      .map((o) => 255 - Number(o))
      .join('.');
  },

  cidrToWildcard(prefix: number): string {
    return this.maskToWildcard(this.cidrToMask(prefix));
  },

  parseCIDR(input: string): ParsedCIDR {
    const raw = input.trim();
    const invalid: ParsedCIDR = {
      valid: false,
      ip: raw,
      prefix: 24,
      subnetMask: '',
      wildcardMask: '',
      networkAddress: '',
      broadcastAddress: '',
      usableHosts: 0,
      isHostAddress: false,
      isNetworkOrBroadcast: false,
    };

    if (!raw.includes('/')) {
      return { ...invalid, error: 'Use CIDR format (e.g. 192.168.10.0/24).' };
    }
    const [ipPart, prefixPart, ...rest] = raw.split('/');
    if (rest.length > 0 || !this.isValidIPv4(ipPart)) {
      return { ...invalid, error: 'Invalid IPv4 address.' };
    }
    if (!/^\d+$/.test(prefixPart) || Number(prefixPart) < 0 || Number(prefixPart) > 32) {
      return { ...invalid, error: 'Prefix must be between /0 and /32.' };
    }

    const prefix = Number(prefixPart);
    const subnetMask = this.cidrToMask(prefix);
    const wildcardMask = this.maskToWildcard(subnetMask);
    const ipInt = ipToUint32(ipPart);
    const maskInt = ipToUint32(subnetMask);
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    const networkAddress = uint32ToIp(netInt);
    const broadcastAddress = uint32ToIp(bcastInt);
    const usableHosts =
      prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, Math.pow(2, 32 - prefix) - 2);
    const isNetworkOrBroadcast =
      prefix < 31 && (ipPart.trim() === networkAddress || ipPart.trim() === broadcastAddress);
    const isHostAddress = prefix === 32 || !isNetworkOrBroadcast;

    return {
      valid: true,
      ip: ipPart.trim(),
      prefix,
      subnetMask,
      wildcardMask,
      networkAddress,
      broadcastAddress,
      usableHosts,
      isHostAddress,
      isNetworkOrBroadcast,
    };
  },

  parseTargetSubnet(ipInput: string, cidrOrWildcard: string): {
    valid: boolean;
    networkIp: string;
    wildcard: string;
    subnetMask?: string;
    prefix?: number;
    error?: string;
  } {
    const rawIp = ipInput.trim();
    const rawMask = cidrOrWildcard.trim();
    if (!rawIp) return { valid: false, networkIp: '', wildcard: '', error: 'IP / CIDR is required.' };

    if (rawIp.includes('/')) {
      const parsed = this.parseCIDR(rawIp);
      if (!parsed.valid) return { valid: false, networkIp: rawIp, wildcard: '', error: parsed.error };
      return {
        valid: true,
        networkIp: parsed.networkAddress,
        wildcard: parsed.wildcardMask,
        subnetMask: parsed.subnetMask,
        prefix: parsed.prefix,
      };
    }

    if (!this.isValidIPv4(rawIp)) {
      return { valid: false, networkIp: rawIp, wildcard: rawMask, error: 'Invalid IPv4 address.' };
    }
    if (!rawMask) {
      return { valid: false, networkIp: rawIp, wildcard: '', error: 'Enter /CIDR, subnet mask, or wildcard.' };
    }
    if (rawMask.startsWith('/')) {
      const parsed = this.parseCIDR(`${rawIp}${rawMask}`);
      if (!parsed.valid) return { valid: false, networkIp: rawIp, wildcard: '', error: parsed.error };
      return {
        valid: true,
        networkIp: parsed.networkAddress,
        wildcard: parsed.wildcardMask,
        subnetMask: parsed.subnetMask,
        prefix: parsed.prefix,
      };
    }
    if (VALID_SUBNET_MASKS.has(rawMask)) {
      const prefix = this.maskToCidr(rawMask) ?? 24;
      const parsed = this.parseCIDR(`${rawIp}/${prefix}`);
      return {
        valid: true,
        networkIp: parsed.networkAddress,
        wildcard: parsed.wildcardMask,
        subnetMask: rawMask,
        prefix,
      };
    }
    if (this.isValidIPv4(rawMask)) {
      const sub = this.wildcardToMask(rawMask);
      return {
        valid: true,
        networkIp: rawIp,
        wildcard: rawMask,
        subnetMask: VALID_SUBNET_MASKS.has(sub) ? sub : undefined,
      };
    }
    return { valid: false, networkIp: rawIp, wildcard: rawMask, error: 'Invalid CIDR, subnet, or wildcard mask.' };
  },

  formatCiscoTarget(target: NetworkTarget): string {
    if (target.mode === 'any') return 'any';
    if (target.mode === 'host') return `host ${target.ip.trim() || '<ip>'}`;
    const parsed = this.parseTargetSubnet(target.ip, target.cidrOrWildcard);
    if (parsed.valid) {
      if (parsed.networkIp === '0.0.0.0' && parsed.wildcard === '255.255.255.255') return 'any';
      if (parsed.wildcard === '0.0.0.0') return `host ${parsed.networkIp}`;
      return `${parsed.networkIp} ${parsed.wildcard}`;
    }
    return `${target.ip.trim() || '<network>'} ${target.cidrOrWildcard.trim() || '<wildcard>'}`;
  },

  validateVlanId(id: string): ValidationResult {
    const v = id.trim();
    if (!v) return { valid: false, error: 'VLAN ID is required.' };
    if (!/^\d+$/.test(v)) return { valid: false, error: 'VLAN ID must be an integer (1–4094).' };
    const n = Number(v);
    if (n < 1 || n > 4094) return { valid: false, error: 'VLAN ID must be between 1 and 4094.' };
    if (n === 1) {
      return { valid: true, warning: 'VLAN 1 is the default VLAN; avoid using it for user data or native trunking.' };
    }
    if (n >= 1002 && n <= 1005) {
      return { valid: true, warning: `VLAN ${n} is reserved for Cisco legacy FDDI/Token Ring defaults.` };
    }
    if (n >= 1006 && n <= 4094) {
      return { valid: true, hint: `Extended-range VLAN (${n}): requires VTP mode transparent or off.` };
    }
    return { valid: true };
  },

  validateVlanList(listStr: string): ValidationResult {
    const raw = listStr.trim();
    if (!raw) return { valid: false, error: 'VLAN list is required (e.g. 10,20,30-35).' };
    const tokens = raw.split(',').map((t) => t.trim());
    let hasDefault1 = false;
    let hasReserved = false;
    let hasExtended = false;

    for (const token of tokens) {
      if (!token) return { valid: false, error: 'Empty item in VLAN list (check commas).' };
      if (token.includes('-')) {
        const parts = token.split('-');
        if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
          return { valid: false, error: `Invalid VLAN range "${token}". Use format start-end (e.g. 30-35).` };
        }
        const a = Number(parts[0]);
        const b = Number(parts[1]);
        if (a < 1 || b > 4094 || a >= b) {
          return { valid: false, error: `Range "${token}" must be within 1–4094 with start < end.` };
        }
        if (a === 1) hasDefault1 = true;
        if (a <= 1005 && b >= 1002) hasReserved = true;
        if (b >= 1006) hasExtended = true;
      } else {
        if (!/^\d+$/.test(token)) {
          return { valid: false, error: `Invalid VLAN ID "${token}".` };
        }
        const n = Number(token);
        if (n < 1 || n > 4094) return { valid: false, error: `VLAN ${n} is outside 1–4094.` };
        if (n === 1) hasDefault1 = true;
        if (n >= 1002 && n <= 1005) hasReserved = true;
        if (n >= 1006) hasExtended = true;
      }
    }

    if (hasReserved) {
      return { valid: true, warning: 'Includes reserved legacy Cisco VLANs (1002–1005).' };
    }
    if (hasDefault1) {
      return { valid: true, warning: 'Includes default VLAN 1; consider pruning VLAN 1 where possible.' };
    }
    if (hasExtended) {
      return { valid: true, hint: 'Includes extended-range VLANs (1006–4094); requires VTP transparent/off.' };
    }
    return { valid: true };
  },

  validatePort(port: string): ValidationResult {
    const v = port.trim().toLowerCase();
    if (!v) return { valid: false, error: 'Port is required.' };
    if (/^\d+$/.test(v)) {
      const n = Number(v);
      return n >= 1 && n <= 65535
        ? { valid: true }
        : { valid: false, error: 'Numeric port must be 1–65535.' };
    }
    if (KNOWN_IOS_PORT_KEYWORDS.has(v)) return { valid: true };
    return { valid: false, error: 'Enter port 1–65535 or valid Cisco IOS keyword (www, domain, ntp, etc.).' };
  },

  validateAclIdentifier(kind: AclKind, isNamed: boolean, value: string): ValidationResult {
    const v = value.trim();
    if (!v) return { valid: false, error: 'ACL identifier is required.' };
    if (isNamed) {
      if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(v)) {
        return { valid: false, error: 'Named ACL must start with a letter and use only letters, digits, _ or -.' };
      }
      return { valid: true };
    }
    if (!/^\d+$/.test(v)) return { valid: false, error: 'Numbered ACL must be an integer.' };
    const n = Number(v);
    if (kind === 'standard') {
      return (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999)
        ? { valid: true }
        : { valid: false, error: 'Standard numbered ACL must be 1–99 or 1300–1999.' };
    }
    return (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699)
      ? { valid: true }
      : { valid: false, error: 'Extended numbered ACL must be 100–199 or 2000–2699.' };
  },

  validateASN(asn: string): ValidationResult & { is4Byte?: boolean; isPrivate?: boolean } {
    const v = asn.trim();
    if (!v) return { valid: false, error: 'AS Number is required.' };
    if (!/^\d+$/.test(v)) return { valid: false, error: 'ASN must be an integer (1–4294967295).' };
    const n = Number(v);
    if (n < 1 || n > 4294967295) {
      return { valid: false, error: 'ASN must be between 1 and 4294967295.' };
    }
    const is4Byte = n > 65535;
    const isPrivate = (n >= 64512 && n <= 65534) || (n >= 4200000000 && n <= 4294967294);
    return { valid: true, is4Byte, isPrivate };
  },

  isRFC1918(ip: string): boolean {
    if (!this.isValidIPv4(ip)) return false;
    const [a, b] = ip.trim().split('.').map(Number);
    return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  },

  isValidIPv6(addr: string): boolean {
    const raw = addr.trim();
    if (!raw || raw.includes(':::')) return false;
    const doubleColonCount = (raw.match(/::/g) || []).length;
    if (doubleColonCount > 1) return false;

    const hexGroup = /^[0-9a-fA-F]{1,4}$/;
    if (doubleColonCount === 1) {
      const [left, right] = raw.split('::');
      const leftGroups = left ? left.split(':') : [];
      const rightGroups = right ? right.split(':') : [];
      if (leftGroups.length + rightGroups.length >= 8) return false;
      return [...leftGroups, ...rightGroups].every((g) => hexGroup.test(g));
    }
    const groups = raw.split(':');
    return groups.length === 8 && groups.every((g) => hexGroup.test(g));
  },

  parseIPv6Prefix(input: string): { valid: boolean; address: string; prefix: number; error?: string } {
    const raw = input.trim();
    if (!raw.includes('/')) {
      return { valid: false, address: raw, prefix: 64, error: 'Use IPv6/prefix format (e.g. 2001:db8:acad:1::1/64).' };
    }
    const [addr, prefStr, ...rest] = raw.split('/');
    if (rest.length > 0 || !this.isValidIPv6(addr)) {
      return { valid: false, address: raw, prefix: 64, error: 'Invalid IPv6 address.' };
    }
    if (!/^\d+$/.test(prefStr) || Number(prefStr) < 0 || Number(prefStr) > 128) {
      return { valid: false, address: addr, prefix: 64, error: 'IPv6 prefix length must be between /0 and /128.' };
    }
    return { valid: true, address: addr, prefix: Number(prefStr) };
  },

  isLinkLocalIPv6(addr: string): boolean {
    const raw = addr.trim().toLowerCase();
    return this.isValidIPv6(raw) && /^fe[89ab][0-9a-f]:/.test(raw);
  },

  validateStpPriority(val: string): ValidationResult {
    const v = val.trim();
    if (!v || !/^\d+$/.test(v)) return { valid: false, error: 'Priority must be an integer (0–61440).' };
    const n = Number(v);
    if (n < 0 || n > 61440) return { valid: false, error: 'STP priority must be between 0 and 61440.' };
    if (n % 4096 !== 0) return { valid: false, error: 'STP priority must be a multiple of 4096 (e.g. 0, 4096, 8192, 24576, 32768).' };
    return { valid: true };
  },
};

// ============================================================================
// 3. CISCO IOS INTERFACE & CLI REFERENCE DATABASES
// ============================================================================

const CISCO_INTERFACES = [
  { name: 'GigabitEthernet0/0', aliases: ['gi0/0', 'g0/0'], category: 'Ethernet', desc: '1Gbps Routed / WAN' },
  { name: 'GigabitEthernet0/1', aliases: ['gi0/1', 'g0/1'], category: 'Ethernet', desc: '1Gbps LAN Port' },
  { name: 'GigabitEthernet1/0/1', aliases: ['gi1/0/1', 'g1/0/1'], category: 'Ethernet', desc: 'Catalyst Access Port' },
  { name: 'GigabitEthernet1/0/1-4', aliases: ['gi1/0/1-4'], category: 'Range', desc: '4-Port EtherChannel Range' },
  { name: 'TenGigabitEthernet1/0/1', aliases: ['te1/0/1', 'tengig1/0/1'], category: 'Ethernet', desc: '10Gbps Core Uplink' },
  { name: 'FastEthernet0/1', aliases: ['fa0/1', 'f0/1'], category: 'Ethernet', desc: '100Mbps Legacy Port' },
  { name: 'Vlan10', aliases: ['vl10', 'vlan10'], category: 'SVI', desc: 'Layer 3 SVI — Corp LAN' },
  { name: 'Vlan20', aliases: ['vl20', 'vlan20'], category: 'SVI', desc: 'Layer 3 SVI — Users/Voice' },
  { name: 'Loopback0', aliases: ['lo0', 'loop0'], category: 'Logical', desc: 'Router-ID / Mgmt Loopback' },
  { name: 'Port-channel1', aliases: ['po1', 'pc1'], category: 'Logical', desc: 'LACP / PAgP Bundle 1' },
  { name: 'Tunnel0', aliases: ['tu0', 'tun0'], category: 'Logical', desc: 'GRE / IPsec VTI Tunnel' },
  { name: 'Null0', aliases: ['nu0', 'null0'], category: 'Logical', desc: 'Discard / Blackhole Route' },
];

const CLI_COMMANDS: CLICommandItem[] = [
  { command: 'ip access-list extended', mode: '(config)#', syntax: 'ip access-list extended <name>', description: 'Create or edit a named Extended IPv4 ACL', templateId: 'acl-dmz' },
  { command: 'ip access-list standard', mode: '(config)#', syntax: 'ip access-list standard <name>', description: 'Create or edit a named Standard IPv4 ACL', templateId: 'acl-vty' },
  { command: 'ip access-group', mode: '(config-if)#', syntax: 'ip access-group <name|num> <in|out>', description: 'Apply an IPv4 ACL to an interface', templateId: 'acl-dmz' },
  { command: 'vlan', mode: '(config)#', syntax: 'vlan <id-or-range>', description: 'Create one or more VLANs in the VLAN database', templateId: 'vlan-create' },
  { command: 'switchport mode access', mode: '(config-if)#', syntax: 'switchport mode access', description: 'Set switchport to unconditional access mode', templateId: 'vlan-access' },
  { command: 'switchport port-security', mode: '(config-if)#', syntax: 'switchport port-security maximum <1-4097>', description: 'Enable Port Security and limit learned MACs', templateId: 'vlan-access' },
  { command: 'switchport mode trunk', mode: '(config-if)#', syntax: 'switchport mode trunk', description: 'Configure 802.1Q trunking on a switchport', templateId: 'vlan-trunk' },
  { command: 'switchport trunk allowed vlan', mode: '(config-if)#', syntax: 'switchport trunk allowed vlan <list>', description: 'Control permitted VLANs on a trunk link', templateId: 'vlan-trunk' },
  { command: 'channel-group', mode: '(config-if)#', syntax: 'channel-group <1-64> mode <active|passive|desirable|auto|on>', description: 'Assign physical ports to an EtherChannel bundle', templateId: 'vlan-etherchannel' },
  { command: 'ip address', mode: '(config-if)#', syntax: 'ip address <ip> <mask> [secondary]', description: 'Assign primary or secondary IPv4 address to L3 interface/SVI', templateId: 'l3-routed' },
  { command: 'ip helper-address', mode: '(config-if)#', syntax: 'ip helper-address <dhcp-server-ip>', description: 'Relay DHCP/UDP broadcasts to a centralized server', templateId: 'l3-svi' },
  { command: 'ip route', mode: '(config)#', syntax: 'ip route <network> <mask> <next-hop|iface> [AD] [name <n>]', description: 'Configure a static or default IPv4 route', templateId: 'routing-static' },
  { command: 'router ospf', mode: '(config)#', syntax: 'router ospf <process-id>', description: 'Enable OSPFv2 routing process', templateId: 'routing-ospf' },
  { command: 'passive-interface default', mode: '(config-router)#', syntax: 'passive-interface default', description: 'Suppress OSPF hellos on all interfaces by default', templateId: 'routing-ospf' },
  { command: 'router bgp', mode: '(config)#', syntax: 'router bgp <local-as>', description: 'Enable BGP routing process and configure peers', templateId: 'routing-bgp' },
  { command: 'neighbor remote-as', mode: '(config-router)#', syntax: 'neighbor <ip> remote-as <asn>', description: 'Define an iBGP or eBGP neighbor', templateId: 'routing-bgp' },
  { command: 'ip nat inside source list', mode: '(config)#', syntax: 'ip nat inside source list <acl> interface <iface> overload', description: 'Configure PAT (NAT Overload) on egress interface', templateId: 'nat-pat' },
  { command: 'ip nat inside source static', mode: '(config)#', syntax: 'ip nat inside source static [tcp|udp] <local> [port] <global> [port]', description: 'Configure Static 1:1 NAT or TCP/UDP Port Forwarding', templateId: 'nat-static' },
  { command: 'crypto key generate rsa', mode: '(config)#', syntax: 'crypto key generate rsa modulus <2048|4096>', description: 'Generate RSA keypair required for SSHv2', templateId: 'sec-ssh' },
  { command: 'ip ssh version 2', mode: '(config)#', syntax: 'ip ssh version 2', description: 'Enforce SSHv2 for encrypted VTY management', templateId: 'sec-ssh' },
  { command: 'transport input ssh', mode: '(config-line)#', syntax: 'transport input ssh', description: 'Restrict VTY lines to SSH only (disable Telnet)', templateId: 'sec-ssh' },
  { command: 'show ip bgp summary', mode: '#', syntax: 'show ip bgp summary', description: 'Display BGP peer states and received prefixes', templateId: 'routing-bgp' },
  { command: 'show ip nat translations', mode: '#', syntax: 'show ip nat translations', description: 'Display active NAT/PAT translation table', templateId: 'nat-pat' },
  { command: 'show access-lists', mode: '#', syntax: 'show access-lists [name|num]', description: 'Display configured ACLs and ACE hit counters', templateId: 'acl-dmz' },
];

// ============================================================================
// 3B. GLOBAL COMMAND PALETTE INDEX & FUZZY SEARCH ENGINE
// ============================================================================

interface PaletteItem {
  id: string;
  title: string;
  category: string;
  snippet: string;
  keywords: string[];
  templateId?: string;
  ospfSubTab?: OspfSubTabId;
  eigrpMode?: 'classic' | 'named';
  actionId?: 'cidr' | 'annotate' | 'wrap' | 'verify' | 'rollback' | 'copy';
}

const PALETTE_ITEMS: PaletteItem[] = [
  // Category 1: ACLs
  {
    id: 'pal-acl-ext',
    title: 'Extended ACL — Block Port / Filter TCP & UDP',
    category: 'Access Control Lists',
    snippet: 'ip access-list extended <name> · permit|deny tcp ... eq <port>',
    keywords: ['block port', 'deny tcp', 'allow ssh', 'permit', 'established', 'acl', 'extended', 'access-list', 'access-group', 'wildcard', 'firewall', 'log', '443', '22', 'dmz'],
    templateId: 'acl-dmz',
  },
  {
    id: 'pal-acl-std',
    title: 'Standard ACL — Restrict VTY / Source IP',
    category: 'Access Control Lists',
    snippet: 'ip access-list standard VTY_MGMT_IN · permit host <ip>',
    keywords: ['standard acl', 'vty', 'management', 'source ip', 'access-list', 'wildcard', 'permit', 'deny'],
    templateId: 'acl-vty',
  },
  // Category 2: VLANs & Switchports
  {
    id: 'pal-vlan-create',
    title: 'Create VLAN(s) & Bulk VLAN Ranges',
    category: 'VLANs & Switching',
    snippet: 'vlan 10,20,30-35 · name CORP_DATA',
    keywords: ['create vlan', 'vlan range', 'vlan database', 'new vlan', 'name'],
    templateId: 'vlan-create',
  },
  {
    id: 'pal-vlan-access',
    title: 'Access Port — PortFast, BPDU Guard & Port Security',
    category: 'VLANs & Switching',
    snippet: 'switchport mode access · spanning-tree portfast · bpduguard',
    keywords: ['portfast', 'bpduguard', 'port security', 'voice vlan', 'access port', 'sticky mac', 'switchport', 'violation', 'shutdown', 'restrict'],
    templateId: 'vlan-access',
  },
  {
    id: 'pal-vlan-trunk',
    title: '802.1Q Trunk Port — Allowed & Native VLANs',
    category: 'VLANs & Switching',
    snippet: 'switchport trunk encapsulation dot1q · allowed vlan · native vlan',
    keywords: ['trunk', 'dot1q', 'native vlan', 'allowed vlan', 'nonegotiate', 'dtp', 'uplink', '802.1q'],
    templateId: 'vlan-trunk',
  },
  {
    id: 'pal-vlan-ec',
    title: 'EtherChannel — LACP / PAgP / Port-Channel',
    category: 'VLANs & Switching',
    snippet: 'channel-group 1 mode active · interface Port-channel1',
    keywords: ['etherchannel', 'lacp', 'pagp', 'port-channel', 'link aggregation', 'bundle', 'active', 'passive', 'desirable'],
    templateId: 'vlan-etherchannel',
  },
  // Category 3: Layer 3 Interfaces & SVI
  {
    id: 'pal-l3-svi',
    title: 'Layer 3 SVI & DHCP Relay (ip helper-address)',
    category: 'L3 Interfaces & SVI',
    snippet: 'interface Vlan10 · ip address ... · ip helper-address <dhcp>',
    keywords: ['svi', 'dhcp relay', 'ip helper-address', 'vlan interface', 'gateway', 'secondary ip', 'interface ip'],
    templateId: 'l3-svi',
  },
  {
    id: 'pal-l3-routed',
    title: 'Routed Layer 3 Interface (no switchport)',
    category: 'L3 Interfaces & SVI',
    snippet: 'interface GigabitEthernet0/0 · no switchport · ip address',
    keywords: ['routed port', 'no switchport', 'interface ip', 'secondary ip', 'no shutdown', 'description', 'l3'],
    templateId: 'l3-routed',
  },
  // Category 4: Routing
  {
    id: 'pal-route-static',
    title: 'Static & Default Routes (0.0.0.0/0 & Floating Static)',
    category: 'Routing',
    snippet: 'ip route 0.0.0.0 0.0.0.0 <next-hop> [AD] [name]',
    keywords: ['default route', '0.0.0.0', 'floating static', 'static route', 'null0', 'administrative distance', 'gateway of last resort', 'ip route'],
    templateId: 'routing-static',
  },
  {
    id: 'pal-route-ospf',
    title: 'OSPFv2 — Global Process, Passive-Interface & Networks',
    category: 'Routing',
    snippet: 'router ospf 1 · passive-interface default · network <net> <wc> area 0',
    keywords: ['ospf', 'ospfv2', 'passive-interface', 'default-information originate', 'area 0', 'router-id', 'wildcard', 'reference-bandwidth'],
    templateId: 'routing-ospf',
    ospfSubTab: 'global',
  },
  {
    id: 'pal-route-ospf-if',
    title: 'OSPFv2 — Interface Tuning (Point-to-Point, Priority, Timers, MD5)',
    category: 'Routing',
    snippet: 'ip ospf network point-to-point · ip ospf priority 0|255 · message-digest',
    keywords: ['ospf interface', 'point-to-point', 'dr', 'bdr', 'priority', 'ospf priority', 'ospf cost', 'hello', 'dead', 'timers', 'md5', 'message-digest', 'ospf auth'],
    templateId: 'routing-ospf',
    ospfSubTab: 'interface',
  },
  {
    id: 'pal-route-ospfv3',
    title: 'OSPFv3 — IPv6 Routing (ipv6 unicast-routing)',
    category: 'Routing',
    snippet: 'ipv6 unicast-routing · ipv6 router ospf 1 · ipv6 ospf 1 area 0',
    keywords: ['ospfv3', 'ipv6', 'ipv6 ospf', 'ipv6 unicast-routing', 'ipv6 routing', 'ipv6 enable'],
    templateId: 'routing-ospfv3',
  },
  {
    id: 'pal-route-eigrp-classic',
    title: 'EIGRP Classic Mode — AS, Networks, Passive & Stub',
    category: 'Routing',
    snippet: 'router eigrp 100 · no auto-summary · eigrp stub connected summary',
    keywords: ['eigrp', 'eigrp classic', 'no auto-summary', 'stub', 'eigrp stub', 'passive-interface'],
    templateId: 'routing-eigrp',
    eigrpMode: 'classic',
  },
  {
    id: 'pal-route-eigrp-named',
    title: 'EIGRP Named Mode — Address-Family & af-interface',
    category: 'Routing',
    snippet: 'router eigrp CORP_EIGRP · address-family ipv4 unicast · af-interface',
    keywords: ['eigrp named', 'af-interface', 'address-family', 'virtual instance', 'eigrp stub'],
    templateId: 'routing-eigrp',
    eigrpMode: 'named',
  },
  {
    id: 'pal-route-bgp',
    title: 'BGP Peering — iBGP/eBGP, Update-Source & Next-Hop-Self',
    category: 'Routing',
    snippet: 'router bgp <as> · neighbor <ip> remote-as <as> · next-hop-self',
    keywords: ['bgp', 'ebgp', 'ibgp', 'next-hop-self', 'update-source', 'as number', 'peering', 'ebgp-multihop', 'loopback0'],
    templateId: 'routing-bgp',
  },
  // Category 5: NAT / PAT
  {
    id: 'pal-nat-pat',
    title: 'PAT (NAT Overload) — Internet Sharing',
    category: 'NAT / PAT',
    snippet: 'ip nat inside source list <acl> interface <wan> overload',
    keywords: ['nat overload', 'pat', 'masquerade', 'internet sharing', 'ip nat inside', 'ip nat outside', 'overload'],
    templateId: 'nat-pat',
  },
  {
    id: 'pal-nat-static',
    title: 'Static 1-to-1 NAT & TCP/UDP Port Forwarding',
    category: 'NAT / PAT',
    snippet: 'ip nat inside source static tcp <local> <port> <global> <port>',
    keywords: ['static nat', 'port forwarding', '1-to-1', 'dmz', 'extendable', 'inside local', 'inside global'],
    templateId: 'nat-static',
  },
  // Category 6: Device Security & SSH
  {
    id: 'pal-sec-ssh',
    title: 'Device Security & SSHv2 Hardening',
    category: 'Device Security & SSH',
    snippet: 'crypto key generate rsa modulus 2048 · ip ssh version 2 · transport input ssh',
    keywords: ['ssh', 'rsa', 'vty', 'hardening', 'hostname', 'enable secret', 'no ip http server', 'banner', 'password encryption', 'login local', '2048', '4096'],
    templateId: 'sec-ssh',
  },
  // Category 7: IPv6 Addressing & Static Routing
  {
    id: 'pal-ipv6-iface',
    title: 'IPv6 Interface Addressing (Global Unicast, EUI-64 & Link-Local)',
    category: 'IPv6 Addressing & Routing',
    snippet: 'ipv6 unicast-routing · ipv6 address 2001:db8::1/64 [eui-64] · fe80::1 link-local',
    keywords: ['ipv6', 'eui-64', 'link-local', 'fe80', 'unicast-routing', 'global unicast', 'ipv6 address'],
    templateId: 'ipv6-interface',
  },
  {
    id: 'pal-ipv6-static',
    title: 'IPv6 Static & Default Routes (::/0 & Link-Local Next-Hop)',
    category: 'IPv6 Addressing & Routing',
    snippet: 'ipv6 route ::/0 GigabitEthernet0/0 fe80::1',
    keywords: ['ipv6 route', 'ipv6 static', '::/0', 'default ipv6', 'fe80', 'floating static', 'ipv6'],
    templateId: 'ipv6-static',
  },
  // Category 8: Spanning Tree & Layer 2 Protection
  {
    id: 'pal-stp-root',
    title: 'Spanning Tree (Rapid PVST+) — Root Bridge & Global PortFast/BPDU Guard',
    category: 'STP & L2 Protection',
    snippet: 'spanning-tree mode rapid-pvst · root primary · portfast bpduguard default',
    keywords: ['stp', 'rapid-pvst', 'spanning-tree', 'root bridge', 'root primary', 'root secondary', 'priority', '4096', 'portfast', 'bpduguard'],
    templateId: 'stp-root',
  },
  {
    id: 'pal-stp-snooping',
    title: 'DHCP Snooping & Dynamic ARP Inspection (DAI)',
    category: 'STP & L2 Protection',
    snippet: 'ip dhcp snooping · ip arp inspection · trust · no information option',
    keywords: ['dhcp snooping', 'dai', 'arp inspection', 'ip arp inspection', 'trust', 'option 82', 'l2 security'],
    templateId: 'stp-snooping',
  },
  {
    id: 'pal-stp-discovery',
    title: 'Discovery Protocols — CDP & LLDP Global / Per-Interface',
    category: 'STP & L2 Protection',
    snippet: 'cdp run · lldp run · no cdp enable · no lldp transmit/receive',
    keywords: ['cdp', 'lldp', 'discovery', 'cdp run', 'lldp run', 'harden edge port'],
    templateId: 'stp-discovery',
  },
  // Category 9: HSRP & IOS DHCP Server
  {
    id: 'pal-hsrp',
    title: 'HSRP v2 — First Hop Redundancy, Preempt & Interface Tracking',
    category: 'HSRP & DHCP Server',
    snippet: 'standby version 2 · standby 10 ip <vip> · preempt · track <if> decrement',
    keywords: ['hsrp', 'standby', 'fhrp', 'preempt', 'virtual ip', 'vip', 'track', 'decrement', 'redundancy'],
    templateId: 'hsrp-fhrp',
  },
  {
    id: 'pal-dhcp-server',
    title: 'IOS DHCP Server — Excluded Ranges, Pool, Gateway & Lease',
    category: 'HSRP & DHCP Server',
    snippet: 'ip dhcp excluded-address · ip dhcp pool · default-router · dns-server · lease',
    keywords: ['dhcp server', 'dhcp pool', 'excluded-address', 'default-router', 'dns-server', 'lease'],
    templateId: 'dhcp-server',
  },
  // Category 10: Management Services & AAA
  {
    id: 'pal-mgmt-ntp',
    title: 'NTP, Syslog & SNMPv2c / SNMPv3 Configuration',
    category: 'Management & AAA',
    snippet: 'ntp server · logging host · logging trap · snmp-server group/user v3 priv',
    keywords: ['ntp', 'syslog', 'logging', 'timestamps', 'snmp', 'snmpv2c', 'snmpv3', 'community', 'aes 128'],
    templateId: 'mgmt-ntp-syslog-snmp',
  },
  {
    id: 'pal-mgmt-aaa',
    title: 'AAA — TACACS+ & RADIUS Server Groups and Method Lists',
    category: 'Management & AAA',
    snippet: 'aaa new-model · tacacs server · aaa authentication login default group tacacs+ local',
    keywords: ['aaa', 'tacacs', 'tacacs+', 'radius', 'aaa new-model', 'authentication', 'authorization', 'accounting'],
    templateId: 'mgmt-aaa',
  },
  // Quick Workspace Tools & Actions
  {
    id: 'act-cidr',
    title: 'Open CIDR / Wildcard Calculator Toolkit',
    category: 'Quick Action',
    snippet: 'Convert CIDR ↔ Subnet Mask ↔ Cisco Wildcard Mask',
    keywords: ['cidr', 'wildcard', 'subnet', 'calculator', 'mask', 'toolkit'],
    actionId: 'cidr',
  },
  {
    id: 'act-annotate',
    title: 'Toggle Annotate Syntax (Explain Commands)',
    category: 'Quick Action',
    snippet: 'Show or hide inline Cisco IOS command explanations',
    keywords: ['annotate', 'explain', 'syntax', 'help', 'learn', 'comments', 'meaning'],
    actionId: 'annotate',
  },
  {
    id: 'act-wrap',
    title: 'Toggle Wrap in conf t / end',
    category: 'Quick Action',
    snippet: 'Prepend enable / configure terminal and append end / write memory',
    keywords: ['wrap', 'conf t', 'configure terminal', 'write memory', 'end'],
    actionId: 'wrap',
  },
  {
    id: 'act-verify',
    title: 'Toggle Verification Commands (show ...)',
    category: 'Quick Action',
    snippet: 'Include or hide Cisco IOS show verification commands',
    keywords: ['verify', 'verification', 'show', 'troubleshoot'],
    actionId: 'verify',
  },
  {
    id: 'act-rollback',
    title: 'Toggle Rollback Script (no ...)',
    category: 'Quick Action',
    snippet: 'Include or hide exact negation commands to undo changes',
    keywords: ['rollback', 'undo', 'no', 'revert', 'backout'],
    actionId: 'rollback',
  },
  {
    id: 'act-copy',
    title: 'Copy Generated CLI to Clipboard',
    category: 'Quick Action',
    snippet: 'Ctrl+Shift+C / Cmd+Shift+C (raw IOS commands only)',
    keywords: ['copy', 'clipboard', 'export', 'cli'],
    actionId: 'copy',
  },
];

function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  const t = target.toLowerCase();
  if (!q) return 1;
  if (t === q) return 120;
  if (t.startsWith(q)) return 95;
  const idx = t.indexOf(q);
  if (idx !== -1) return 80 - Math.min(idx, 30);

  // Token-based partial matching
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => t.includes(w))) {
    return 70;
  }

  // Subsequence fuzzy match
  let qi = 0;
  let consecutive = 0;
  let score = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      score += 4 + consecutive * 2;
    } else {
      consecutive = 0;
    }
  }
  return qi === q.length ? Math.min(score, 65) : 0;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-cyan-500/30 text-cyan-200 rounded px-0.5">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

// ============================================================================
// 3C. CONTEXT-AWARE CISCO IOS COMMAND EXPLANATION ENGINE (ANNOTATE SYNTAX)
// ============================================================================

function describeWildcard(wc: string): string | null {
  if (!networkHelpers.isValidIPv4(wc)) return null;
  const sub = networkHelpers.wildcardToMask(wc);
  const cidr = networkHelpers.maskToCidr(sub);
  if (cidr !== null) {
    return `Wildcard ${wc} is the inverse of subnet mask ${sub} (/${cidr}): 0-bits must match, 1-bits are ignored.`;
  }
  return `Wildcard ${wc}: 0-bits require an exact match while 1-bits are ignored.`;
}

function explainIosLine(rawLine: string): string | null {
  const line = rawLine.trim();
  if (!line || line.startsWith('!')) return null;

  // Session wrappers
  if (line === 'enable') return 'Enters Privileged EXEC mode (#) to allow configuration changes.';
  if (line === 'configure terminal') return 'Enters Global Configuration mode ((config)#) to modify the running configuration.';
  if (line === 'end') return 'Exits directly back to Privileged EXEC mode (#).';
  if (line === 'exit') return 'Steps up one level in the IOS configuration hierarchy.';
  if (line === 'write memory') return 'Saves the running-config to NVRAM (startup-config) so changes survive a reboot.';

  // Verification commands
  if (line.startsWith('show ')) {
    if (line.startsWith('show access-lists')) return 'Displays configured ACLs and live packet hit counters for each ACE.';
    if (line.startsWith('show vlan')) return 'Verifies VLAN existence, active status, and assigned switchports.';
    if (line.startsWith('show interfaces trunk')) return 'Displays active 802.1Q trunks, native VLANs, and allowed/pruned VLAN lists.';
    if (line.startsWith('show etherchannel')) return 'Shows Port-channel bundle status and member flags (e.g., P = bundled).';
    if (line.startsWith('show ip interface brief')) return 'Summarizes Layer 3 interface IPv4 addresses and Layer 1/Layer 2 up/up status.';
    if (line.startsWith('show ip route')) return 'Inspects the IPv4 routing table (RIB) to verify installed routes and next hops.';
    if (line.startsWith('show ip cef')) return 'Inspects the Cisco Express Forwarding (FIB) table used for hardware packet switching.';
    if (line.startsWith('show ip ospf neighbor')) return 'Confirms OSPFv2 neighbor adjacencies have reached the FULL state.';
    if (line.startsWith('show ip ospf interface')) return 'Displays OSPFv2 interface timers, network type, DR/BDR role, cost, and area.';
    if (line.startsWith('show ipv6 ospf neighbor')) return 'Confirms OSPFv3 IPv6 neighbor adjacencies have reached the FULL state.';
    if (line.startsWith('show ipv6 route ospf')) return 'Displays IPv6 prefixes learned via OSPFv3 in the IPv6 routing table.';
    if (line.startsWith('show ipv6 ospf interface')) return 'Displays OSPFv3 per-interface area assignment, cost, and network type.';
    if (line.startsWith('show ip eigrp neighbors')) return 'Verifies active EIGRP neighbor relationships, hold timers, and SRTT.';
    if (line.startsWith('show ip eigrp topology')) return 'Displays EIGRP Successors and Feasible Successors in the topology table.';
    if (line.startsWith('show ip bgp summary')) return 'Displays BGP peer states, AS numbers, and received prefix counts.';
    if (line.startsWith('show ip nat translations')) return 'Lists active dynamic PAT and static NAT translation entries.';
    if (line.startsWith('show ip ssh')) return 'Verifies SSH version, timeout, and authentication retry parameters.';
    return 'Read-only verification command to confirm operational state after applying changes.';
  }

  // Rollback / Negation commands (except standard hardening commands)
  if (line === 'no shutdown') return 'Administratively enables the interface (brings it out of admin-down state).';
  if (line === 'no switchport') return 'Converts a Layer 2 switchport into a routed Layer 3 interface so it can hold an IP address.';
  if (line === 'no ip http server') return 'Disables unencrypted HTTP web management to reduce the device attack surface.';
  if (line === 'no ip http secure-server') return 'Disables HTTPS web management when CLI/SSH-only administration is preferred.';
  if (line.startsWith('no passive-interface ')) {
    return `Explicitly allows OSPF Hello packets on ${line.replace('no passive-interface ', '')} so neighbor adjacencies can form.`;
  }
  if (line.startsWith('no ')) {
    return `Rollback / negation command: removes the "${line.slice(3)}" configuration from the device.`;
  }

  // ACLs
  if (line.startsWith('ip access-list extended ')) return 'Creates/edits a Named Extended ACL that filters by protocol, source/destination IP, and L4 ports.';
  if (line.startsWith('ip access-list standard ')) return 'Creates/edits a Named Standard ACL that filters traffic solely by source IPv4 address.';
  if (line.startsWith('remark ') || line.includes(' remark ')) return 'Adds a non-functional documentation comment inside the ACL for operational clarity.';
  if (line.startsWith('ip access-group ')) {
    const dir = line.endsWith(' in') ? 'inbound (entering)' : 'outbound (leaving)';
    return `Applies the ACL to this interface to filter ${dir} Layer 3 traffic.`;
  }
  if (/^(\d+\s+)?(permit|deny)\s+/.test(line) || /^access-list\s+\d+\s+(permit|deny)\s+/.test(line)) {
    const notes: string[] = [];
    const isPermit = /\bpermit\b/.test(line);
    notes.push(isPermit ? 'Permits matching packets.' : 'Drops matching packets.');
    const wcMatch = line.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\s+(0\.\d{1,3}\.\d{1,3}\.\d{1,3}|255\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);
    if (wcMatch) {
      const wcNote = describeWildcard(wcMatch[2]);
      if (wcNote) notes.push(wcNote);
    }
    if (/\bhost\s+\d/.test(line)) notes.push('`host <ip>` is shorthand for a /32 exact match (wildcard 0.0.0.0).');
    if (/\bany\b/.test(line)) notes.push('`any` matches all IPv4 addresses (0.0.0.0 255.255.255.255).');
    if (/\bestablished\b/.test(line)) {
      notes.push('`established` matches return TCP packets with ACK or RST flags set, allowing replies while blocking unsolicited inbound SYNs.');
    }
    if (/\blog\b/.test(line)) notes.push('`log` sends a syslog/console message on match (triggers CPU process switching).');
    return notes.join(' ');
  }

  // VLANs & Switchports
  if (line.startsWith('vlan ')) return 'Creates or enters the specified VLAN(s) in the switch VLAN database.';
  if (line.startsWith('name ')) return 'Assigns a descriptive name to the VLAN for easier troubleshooting.';
  if (line === 'switchport mode access') return 'Hardcodes the port as an untagged Layer 2 access port (disables DTP trunk negotiation).';
  if (line.startsWith('switchport access vlan ')) return 'Assigns the port to the specified data VLAN.';
  if (line.startsWith('switchport voice vlan ')) return 'Enables a separate 802.1Q-tagged VLAN for IP phones while keeping PC traffic untagged.';
  if (line === 'spanning-tree portfast') return 'Skips the 30-second STP Listening/Learning delay so end devices get immediate link-up.';
  if (line === 'spanning-tree bpduguard enable') return 'Immediately err-disables the port if a BPDU is received, preventing rogue switches and loops.';
  if (line === 'switchport port-security') return 'Enables Layer 2 MAC address filtering on this access port.';
  if (line.startsWith('switchport port-security maximum ')) return 'Limits the maximum number of distinct MAC addresses allowed on this port.';
  if (line.startsWith('switchport port-security violation ')) return 'Defines the action (shutdown, restrict, or protect) when unauthorized MACs exceed the limit.';
  if (line === 'switchport port-security mac-address sticky') return 'Dynamically learns connected MAC addresses and saves them into the running-config.';
  if (line === 'switchport trunk encapsulation dot1q') return 'Sets IEEE 802.1Q VLAN tagging encapsulation on the trunk link.';
  if (line === 'switchport mode trunk') return 'Unconditionally configures the port as an 802.1Q trunk carrying multiple VLANs.';
  if (line === 'switchport nonegotiate') return 'Disables Dynamic Trunking Protocol (DTP) frames to harden the trunk link.';
  if (line.startsWith('switchport trunk allowed vlan ')) return 'Prunes the trunk so only the specified VLANs can traverse this link.';
  if (line.startsWith('switchport trunk native vlan ')) return 'Sets the untagged native VLAN on the trunk (must match both ends; avoid VLAN 1).';
  if (line.startsWith('channel-group ')) {
    const mode = line.split(' ').pop();
    const proto = mode === 'active' || mode === 'passive' ? 'LACP (802.3ad)' : mode === 'desirable' || mode === 'auto' ? 'Cisco PAgP' : 'static (no negotiation)';
    return `Bundles physical interfaces into a logical Port-channel using ${proto} (${mode}).`;
  }

  // Interfaces & L3
  if (line.startsWith('interface range ')) return 'Applies the following commands simultaneously to a range of physical switchports.';
  if (line.startsWith('interface Vlan')) return 'Enters a Layer 3 Switched Virtual Interface (SVI) acting as the default gateway for that VLAN.';
  if (line.startsWith('interface Loopback')) return 'Creates an always-up logical interface ideal for Router-IDs, BGP peering, and management.';
  if (line.startsWith('interface Port-channel')) return 'Configures the logical EtherChannel bundle interface (settings propagate to members).';
  if (line.startsWith('interface ')) return 'Enters Interface Configuration mode ((config-if)#) for the specified port.';
  if (line.startsWith('description ')) return 'Adds a local operational label to identify what is connected to this interface.';
  if (line.startsWith('ip address ')) {
    return line.endsWith(' secondary')
      ? 'Assigns an additional secondary IPv4 subnet to the same interface.'
      : 'Assigns the primary IPv4 address and dotted-decimal subnet mask to this Layer 3 interface.';
  }
  if (line.startsWith('ip helper-address ')) return 'Relays Layer 2 DHCP/UDP broadcasts as unicast packets to the specified DHCP server.';
  if (line === 'shutdown') return 'Administratively shuts down the interface.';

  // Routing
  if (line.startsWith('ipv6 unicast-routing')) return 'Globally enables IPv6 packet forwarding and dynamic IPv6 routing protocols on the router.';
  if (line.startsWith('ipv6 router ospf ')) return 'Creates an OSPFv3 IPv6 routing process with the locally significant Process ID.';
  if (line === 'ipv6 enable') return 'Enables IPv6 processing and auto-generates an FE80:: link-local address needed for OSPFv3 peering.';
  if (line.startsWith('ipv6 ospf ') && line.includes(' area ')) return 'Enables OSPFv3 directly on this interface and assigns it to the specified Area.';
  if (line === 'ipv6 ospf network point-to-point') return 'Sets OSPFv3 network type to point-to-point to skip DR/BDR election and speed convergence.';
  if (line.startsWith('ipv6 ospf cost ')) return 'Overrides the auto-calculated OSPFv3 interface metric for path selection.';
  if (line.startsWith('ipv6 ospf priority ')) return 'Sets OSPFv3 DR/BDR election priority (0 = never become DR/BDR, 255 = highest preference).';

  if (line.startsWith('ip ospf ') && line.includes(' area ')) return 'Enables OSPFv2 directly on this interface for the specified Process ID and Area.';
  if (line.startsWith('ip ospf network ')) {
    const netType = line.replace('ip ospf network ', '');
    return netType === 'point-to-point'
      ? 'Configures OSPF point-to-point mode: skips DR/BDR election and speeds up neighbor convergence.'
      : `Sets the OSPF interface network type to ${netType}.`;
  }
  if (line.startsWith('ip ospf priority ')) {
    const prio = line.replace('ip ospf priority ', '');
    if (prio === '0') return 'Priority 0 ensures this router will NEVER be elected DR or BDR on this segment.';
    if (prio === '255') return 'Priority 255 gives this router the highest preference to win the DR election.';
    return `Sets OSPF DR/BDR election priority to ${prio} (default is 1; higher wins).`;
  }
  if (line.startsWith('ip ospf cost ')) return 'Manually overrides the OSPF interface cost metric used in SPF path calculation.';
  if (line.startsWith('ip ospf hello-interval ')) return 'Sets how frequently (in seconds) OSPF Hello packets are sent; must match neighbors.';
  if (line.startsWith('ip ospf dead-interval ')) return 'Sets how long (in seconds) before a silent OSPF neighbor is declared down; must match neighbors.';
  if (line === 'ip ospf authentication message-digest') return 'Enables MD5 cryptographic authentication on this OSPF interface.';
  if (line.startsWith('ip ospf message-digest-key ')) return 'Configures the MD5 Key ID and shared secret used to authenticate OSPF packets.';

  if (line.startsWith('router eigrp ')) {
    const arg = line.replace('router eigrp ', '');
    return /^\d+$/.test(arg)
      ? `Starts Classic EIGRP routing for Autonomous System ${arg} (must match all neighbors).`
      : `Starts EIGRP Named Mode under virtual instance "${arg}" for unified address-family configuration.`;
  }
  if (line.startsWith('address-family ipv4 unicast autonomous-system ')) {
    return 'Configures the IPv4 unicast address-family and EIGRP Autonomous System inside Named Mode.';
  }
  if (line === 'exit-address-family') return 'Exits the EIGRP Named Mode address-family sub-mode.';
  if (line === 'af-interface default') return 'Applies default interface-level EIGRP settings (such as passive-interface) to all interfaces in Named Mode.';
  if (line.startsWith('af-interface ')) return `Enters Named Mode interface configuration for ${line.replace('af-interface ', '')}.`;
  if (line === 'exit-af-interface') return 'Exits the EIGRP Named Mode af-interface sub-mode.';
  if (line === 'passive-interface') return 'Suppresses EIGRP Hellos on the selected af-interface(s) so adjacencies cannot form.';
  if (line === 'no passive-interface') return 'Re-enables EIGRP Hellos on this af-interface, overriding af-interface default.';
  if (line === 'no auto-summary') return 'Disables legacy classful route summarization in Classic EIGRP so discontiguous subnets route properly.';
  if (line.startsWith('eigrp router-id ')) return 'Hardcodes the 32-bit EIGRP Router ID used for loop prevention and external route tagging.';
  if (line.startsWith('eigrp stub')) {
    return line.includes('receive-only')
      ? 'Configures EIGRP receive-only stub: advertises no routes and limits SIA query scope.'
      : 'Configures EIGRP stub routing: limits EIGRP Query propagation and advertises only selected route types.';
  }
  if (line.startsWith('network ') && !line.includes(' area ') && !line.includes(' mask ')) {
    const parts = line.split(/\s+/);
    const wcNote = parts[2] ? describeWildcard(parts[2]) : null;
    return `Enables EIGRP on interfaces matching ${parts[1] || ''}. ${wcNote || ''}`.trim();
  }
  if (line.startsWith('router ospf ')) return 'Starts the OSPFv2 dynamic routing process with the locally significant Process ID.';
  if (line.startsWith('router-id ') || line.startsWith('bgp router-id ')) return 'Hardcodes a stable 32-bit Router ID to prevent elections from flapping on interface changes.';
  if (line.startsWith('auto-cost reference-bandwidth ')) return 'Scales OSPF cost calculations so 1G/10G/40G links receive distinct, accurate metrics.';
  if (line === 'passive-interface default') return 'Suppresses OSPF Hellos on all interfaces by default so adjacencies only form on explicit exceptions.';
  if (line.startsWith('default-information originate')) {
    return line.includes('always')
      ? 'Unconditionally advertises a default route (0.0.0.0/0) into OSPF even without one in the local RIB.'
      : 'Advertises a default route (0.0.0.0/0) into OSPF if a default route exists in the local routing table.';
  }
  if (line.startsWith('network ') && line.includes(' area ')) {
    const m = line.match(/^network\s+\S+\s+(\S+)\s+area\s+(\S+)/);
    const wcNote = m ? describeWildcard(m[1]) : null;
    return `Enables OSPF on interfaces matching this prefix in Area ${m?.[2] || '0'}. ${wcNote || ''}`.trim();
  }
  if (line.startsWith('router bgp ')) return 'Enters BGP routing configuration for the specified local Autonomous System (AS).';
  if (line.startsWith('neighbor ') && line.includes(' remote-as ')) return 'Defines a BGP peer; matching local AS forms iBGP, while a different AS forms eBGP.';
  if (line.startsWith('neighbor ') && line.includes(' update-source ')) return 'Sources BGP TCP sessions from the specified interface (e.g. Loopback0) for path redundancy.';
  if (line.startsWith('neighbor ') && line.includes(' next-hop-self')) return 'Rewrites the BGP NEXT_HOP attribute to this router’s IP so iBGP peers can reach eBGP routes.';
  if (line.startsWith('neighbor ') && line.includes(' ebgp-multihop')) return 'Increases the IP TTL above 1 so eBGP neighbors not directly connected (e.g. Loopbacks) can peer.';
  if (line.startsWith('network ') && line.includes(' mask ')) return 'Originates and advertises this exact prefix into BGP (must exist in the local IP routing table).';

  // NAT / PAT
  if (line === 'ip nat inside') return 'Marks this interface as facing the private internal LAN for NAT translation.';
  if (line === 'ip nat outside') return 'Marks this interface as facing the public external WAN for NAT translation.';
  if (line.startsWith('ip nat inside source list ') && line.includes(' overload')) {
    return 'Configures PAT (Many-to-One NAT Overload), sharing the outside interface IP via unique Layer 4 port numbers.';
  }
  if (line.startsWith('ip nat inside source static ')) {
    const isPort = /\b(tcp|udp)\b/.test(line);
    const ext = line.includes(' extendable') ? ' `extendable` allows multiple static translations to share the same global IP.' : '';
    return isPort
      ? `Configures static Layer 4 port forwarding from a public IP:port to an internal server.${ext}`
      : `Creates a persistent 1-to-1 static NAT mapping between an inside local IP and an inside global IP.${ext}`;
  }

  // Device Security & SSH
  if (line.startsWith('hostname ')) return 'Sets the device hostname (also required alongside domain-name to generate RSA keys).';
  if (line.startsWith('ip domain name ')) return 'Sets the DNS domain name used to form the FQDN for the SSH RSA keypair.';
  if (line === 'service password-encryption') return 'Obfuscates plaintext passwords in the running-config using Type 7 encryption.';
  if (line.startsWith('username ') && line.includes(' secret ')) return 'Creates a privileged local admin account using a strong one-way cryptographic hash (secret).';
  if (line.startsWith('enable secret ')) return 'Sets a strongly hashed password to protect Privileged EXEC (#) mode.';
  if (line.startsWith('crypto key generate rsa ')) return 'Generates the RSA asymmetric keypair required to enable SSHv2.';
  if (line === 'ip ssh version 2') return 'Enforces SSHv2 only, disabling the deprecated and vulnerable SSHv1 protocol.';
  if (line.startsWith('ip ssh time-out ')) return 'Limits how long an unauthenticated SSH session can remain open before disconnecting.';
  if (line.startsWith('ip ssh authentication-retries ')) return 'Caps failed SSH login attempts per connection to mitigate brute-force attacks.';
  if (line.startsWith('banner motd')) return 'Displays a legal warning banner to all users before login.';
  if (line.startsWith('line vty ')) return 'Enters Virtual Teletype (VTY) line configuration for remote SSH/Telnet sessions.';
  if (line === 'login local') return 'Authenticates VTY users against the local username/secret database.';
  if (line === 'transport input ssh') return 'Restricts VTY access strictly to encrypted SSH, blocking insecure Telnet.';
  if (line.startsWith('exec-timeout ')) return 'Automatically disconnects idle VTY sessions after the configured minutes and seconds.';
  if (line.startsWith('access-class ')) return 'Applies a Standard ACL to VTY lines to restrict which management IPs can initiate SSH.';

  // Category 7: IPv6 Addressing & Static Routing
  if (line.startsWith('ipv6 address ') && line.endsWith(' link-local')) {
    return 'Configures a custom FE80:: link-local IPv6 address on this interface (easier to remember as a default gateway).';
  }
  if (line.startsWith('ipv6 address ') && line.endsWith(' eui-64')) {
    return 'Assigns the IPv6 /64 prefix and auto-generates the 64-bit host interface ID from the port MAC address using EUI-64.';
  }
  if (line.startsWith('ipv6 address ')) {
    return 'Assigns a static Global Unicast IPv6 address and prefix length to this interface.';
  }
  if (line.startsWith('ipv6 route ')) {
    const isDef = line.includes('::/0');
    const hasLinkLocal = /\bfe[89ab][0-9a-f]:/i.test(line);
    return `${isDef ? 'Configures the IPv6 default route (::/0).' : 'Installs a static IPv6 route.'}${
      hasLinkLocal ? ' An exit interface is mandatory because link-local (FE80::) next-hops are only unique per link.' : ''
    }`;
  }

  // Category 8: STP & Layer 2 Protection
  if (line === 'spanning-tree mode rapid-pvst') return 'Enables Rapid PVST+ (802.1w per-VLAN) for sub-second STP convergence instead of legacy 802.1D.';
  if (line.startsWith('spanning-tree vlan ') && line.includes(' root primary')) {
    return 'Automatically lowers this switch’s bridge priority below the current root so it becomes the STP Root Bridge.';
  }
  if (line.startsWith('spanning-tree vlan ') && line.includes(' root secondary')) {
    return 'Sets bridge priority to 28672 so this switch takes over as Root Bridge if the primary root fails.';
  }
  if (line.startsWith('spanning-tree vlan ') && line.includes(' priority ')) {
    return 'Manually sets the STP bridge priority (must be a multiple of 4096; lowest value wins Root Bridge election).';
  }
  if (line === 'spanning-tree portfast default') return 'Globally enables PortFast on all non-trunk access ports for immediate link-up.';
  if (line === 'spanning-tree portfast bpduguard default') return 'Globally enables BPDU Guard on all PortFast ports to err-disable them if a rogue switch sends BPDUs.';
  if (line === 'ip dhcp snooping') return 'Globally enables DHCP Snooping to block rogue DHCP servers and build the IP-to-MAC binding table.';
  if (line.startsWith('ip dhcp snooping vlan ')) return 'Activates DHCP Snooping on the specified untrusted access VLANs.';
  if (line === 'no ip dhcp snooping information option') return 'Disables Option 82 insertion so standalone switches without a DHCP relay agent do not drop client requests.';
  if (line === 'ip dhcp snooping trust') return 'Marks this uplink port as trusted so legitimate DHCP Server replies (DHCPOFFER/ACK) are permitted.';
  if (line.startsWith('ip arp inspection vlan ')) return 'Enables Dynamic ARP Inspection (DAI) on these VLANs to validate ARP packets against the DHCP Snooping binding table.';
  if (line === 'ip arp inspection trust') return 'Marks this uplink port as trusted so DAI bypasses ARP validation on switch-to-switch trunks.';
  if (line === 'cdp run') return 'Globally enables Cisco Discovery Protocol (CDP) on the device.';
  if (line === 'lldp run') return 'Globally enables IEEE 802.1AB Link Layer Discovery Protocol (LLDP) for multi-vendor neighbor discovery.';
  if (line === 'cdp enable') return 'Enables CDP neighbor advertisements on this specific interface.';
  if (line === 'lldp transmit') return 'Allows this interface to transmit LLDP frames to connected neighbors.';
  if (line === 'lldp receive') return 'Allows this interface to receive and process LLDP frames from connected neighbors.';

  // Category 9: HSRP & IOS DHCP Server
  if (line === 'standby version 2') return 'Enables HSRPv2 (supports groups 0–4095, millisecond timers, and IPv6). Must match on all group peers.';
  if (line.startsWith('standby ') && line.includes(' ip ')) return 'Assigns the shared HSRP Virtual IP (default gateway) for end hosts on this subnet.';
  if (line.startsWith('standby ') && line.includes(' priority ')) return 'Sets HSRP election priority (default 100; highest value becomes the Active router).';
  if (line.startsWith('standby ') && line.includes(' preempt')) return 'Allows a higher-priority router to immediately reclaim the Active HSRP role after recovering.';
  if (line.startsWith('standby ') && line.includes(' track ')) return 'Tracks an uplink interface and decrements HSRP priority if it goes down, triggering automatic failover.';
  if (line.startsWith('ip dhcp excluded-address ')) return 'Reserves static IP addresses (gateways, servers, printers) so the IOS DHCP server never leases them.';
  if (line.startsWith('ip dhcp pool ')) return 'Creates or enters a named IOS DHCP address pool configuration block.';
  if (line.startsWith('default-router ')) return 'Provides the default gateway IPv4 address (DHCP Option 3) to DHCP clients.';
  if (line.startsWith('dns-server ')) return 'Provides the DNS server IPv4 address (DHCP Option 6) to DHCP clients.';
  if (line.startsWith('domain-name ')) return 'Provides the DNS domain suffix (DHCP Option 15) to DHCP clients.';
  if (line.startsWith('lease ')) return 'Sets how long a client may keep its leased IPv4 address before renewal.';

  // Category 10: Management Services & AAA
  if (line.startsWith('ntp server ')) return 'Synchronizes the device clock with an authoritative NTP time server for accurate logs and certificates.';
  if (line.startsWith('logging host ')) return 'Forwards syslog event messages to a centralized Syslog collector.';
  if (line.startsWith('logging trap ')) return 'Sets the maximum syslog severity level sent to remote syslog servers.';
  if (line === 'service timestamps log datetime msec') return 'Adds millisecond-precision date/time stamps to all syslog messages for incident correlation.';
  if (line.startsWith('snmp-server community ')) return 'Configures an SNMPv2c community string with Read-Only (RO) or Read-Write (RW) access.';
  if (line.startsWith('snmp-server group ')) return 'Defines an SNMPv3 security group and enforces authentication/encryption level (e.g., v3 priv).';
  if (line.startsWith('snmp-server user ')) return 'Creates an SNMPv3 user bound to a group with cryptographic authentication (SHA/MD5) and privacy (AES/DES).';
  if (line === 'aaa new-model') return 'Globally enables the Cisco AAA framework for centralized TACACS+/RADIUS authentication, authorization, and accounting.';
  if (line.startsWith('tacacs server ') || line.startsWith('radius server ')) return 'Defines a modern named AAA server object (replaces deprecated tacacs-server/radius-server host syntax).';
  if (line.startsWith('address ipv4 ')) return 'Specifies the IPv4 address of the TACACS+ or RADIUS server.';
  if (line.startsWith('key ')) return 'Configures the shared secret key used to encrypt communication with the AAA server.';
  if (line.startsWith('aaa group server ')) return 'Creates a named AAA server group to bundle one or more TACACS+/RADIUS servers for failover.';
  if (line.startsWith('server name ')) return 'Binds the named AAA server definition into this server group.';
  if (line.startsWith('aaa authentication login ')) return 'Attempts login authentication against the AAA server group first, falling back to local accounts if unreachable.';
  if (line.startsWith('aaa authorization exec ')) return 'Authorizes user privilege levels and EXEC shell access via the AAA server, with local fallback.';
  if (line.startsWith('aaa accounting exec ')) return 'Logs EXEC session start and stop events to the AAA server for audit trails.';

  return null;
}

// ============================================================================
// 4. REUSABLE SMART AUTOCOMPLETE COMPONENTS
// ============================================================================

const InterfaceAutocomplete: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  invalid?: boolean;
}> = ({ value, onChange, placeholder = 'e.g. GigabitEthernet0/1, Vlan10', invalid }) => {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return CISCO_INTERFACES;
    return CISCO_INTERFACES.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.aliases.some((a) => a.startsWith(q)) ||
        item.desc.toLowerCase().includes(q)
    );
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      if (filtered[activeIdx]) {
        e.preventDefault();
        onChange(filtered[activeIdx].name);
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative flex-1">
      <input
        type="text"
        value={value}
        onFocus={() => {
          setOpen(true);
          setActiveIdx(0);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIdx(0);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full bg-slate-950 border rounded-lg px-3 py-2 text-xs sm:text-sm font-mono text-slate-100 placeholder:text-slate-500 outline-none transition ${
          invalid
            ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
            : 'border-slate-700/80 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
        }`}
      />
      {open && filtered.length > 0 && (
        <ul className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-slate-900 border border-slate-700 rounded-lg shadow-2xl shadow-black/80 z-50 divide-y divide-slate-800">
          {filtered.map((item, idx) => (
            <li
              key={item.name}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(item.name);
                setOpen(false);
              }}
              className={`px-3 py-2 cursor-pointer flex items-center justify-between gap-2 text-xs ${
                idx === activeIdx ? 'bg-cyan-500/15' : 'hover:bg-slate-800/70'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-cyan-300 font-medium truncate">{item.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                  {item.category}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 truncate hidden sm:inline">{item.desc}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const PortProtocolAutocomplete: React.FC<{
  value: string;
  onChange: (val: string) => void;
  protocolFilter?: 'tcp' | 'udp';
  placeholder?: string;
  invalid?: boolean;
}> = ({ value, onChange, protocolFilter, placeholder = 'Port / keyword', invalid }) => {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [preferKeyword, setPreferKeyword] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    return WELL_KNOWN_PORTS.filter((p) => {
      if (protocolFilter === 'tcp' && p.protocol === 'UDP') return false;
      if (protocolFilter === 'udp' && p.protocol === 'TCP') return false;
      if (!q) return true;
      return (
        p.keyword.toLowerCase().includes(q) ||
        String(p.portNum).includes(q) ||
        p.desc.toLowerCase().includes(q)
      );
    });
  }, [value, protocolFilter]);

  const selectPort = (p: PortEntry) => {
    onChange(preferKeyword && p.iosKeyword ? p.iosKeyword : String(p.portNum));
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      if (filtered[activeIdx]) {
        e.preventDefault();
        selectPort(filtered[activeIdx]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative flex-1 min-w-[120px]">
      <input
        type="text"
        value={value}
        onFocus={() => {
          setOpen(true);
          setActiveIdx(0);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIdx(0);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 outline-none transition ${
          invalid
            ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
            : 'border-slate-700/80 focus:border-cyan-500'
        }`}
      />
      {open && (
        <div className="absolute left-0 right-0 mt-1 min-w-[250px] bg-slate-900 border border-slate-700 rounded-lg shadow-2xl shadow-black/80 z-50 overflow-hidden">
          <div className="px-2.5 py-1.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Output:</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setPreferKeyword((v) => !v);
              }}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono border border-slate-700"
            >
              {preferKeyword ? 'IOS Keyword (www)' : 'Numeric (80)'}
            </button>
          </div>
          <ul className="max-h-48 overflow-y-auto divide-y divide-slate-800">
            {filtered.map((p, idx) => (
              <li
                key={p.portNum}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectPort(p);
                }}
                className={`px-2.5 py-1.5 cursor-pointer flex items-center justify-between gap-2 text-xs ${
                  idx === activeIdx ? 'bg-cyan-500/15' : 'hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-cyan-300 font-medium">
                    {preferKeyword && p.iosKeyword ? p.iosKeyword : p.portNum}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">:{p.portNum}</span>
                  <span className="text-[9px] px-1 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                    {p.protocol}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 truncate">{p.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const NetworkTargetInput: React.FC<{
  label: string;
  value: NetworkTarget;
  onChange: (next: NetworkTarget) => void;
}> = ({ label, value, onChange }) => {
  const handleIpChange = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '0.0.0.0/0') {
      onChange({ mode: 'any', ip: '', cidrOrWildcard: '' });
      return;
    }
    if (trimmed.includes('/')) {
      const parsed = networkHelpers.parseCIDR(trimmed);
      if (parsed.valid) {
        if (parsed.prefix === 32) {
          onChange({ mode: 'host', ip: parsed.ip, cidrOrWildcard: '' });
          return;
        }
        onChange({ mode: 'subnet', ip: raw, cidrOrWildcard: `/${parsed.prefix}` });
        return;
      }
    }
    onChange({ ...value, ip: raw });
  };

  const parsedSubnet =
    value.mode === 'subnet' ? networkHelpers.parseTargetSubnet(value.ip, value.cidrOrWildcard) : null;
  const hostValid = value.mode === 'host' ? networkHelpers.isValidIPv4(value.ip) : true;
  const cliPreview = networkHelpers.formatCiscoTarget(value);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase text-slate-400 w-12">{label}</span>

        <div className="inline-flex rounded-lg bg-slate-950 border border-slate-700/80 p-0.5">
          {(['any', 'host', 'subnet'] as AddrMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange({ ...value, mode: m })}
              className={`px-2 py-1 rounded-md text-[11px] font-mono transition ${
                value.mode === m
                  ? 'bg-cyan-500/20 text-cyan-200 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {value.mode === 'host' && (
          <input
            type="text"
            value={value.ip}
            onChange={(e) => handleIpChange(e.target.value)}
            placeholder="e.g. 10.99.0.15"
            className={`flex-1 min-w-[140px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none ${
              !hostValid ? 'border-rose-500/80' : 'border-slate-700/80 focus:border-cyan-500'
            }`}
          />
        )}

        {value.mode === 'subnet' && (
          <>
            <input
              type="text"
              value={value.ip}
              onChange={(e) => handleIpChange(e.target.value)}
              placeholder="192.168.10.0/24"
              className={`flex-1 min-w-[140px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none ${
                parsedSubnet && !parsedSubnet.valid
                  ? 'border-rose-500/80'
                  : 'border-slate-700/80 focus:border-cyan-500'
              }`}
            />
            {!value.ip.includes('/') && (
              <input
                type="text"
                value={value.cidrOrWildcard}
                onChange={(e) => onChange({ ...value, cidrOrWildcard: e.target.value })}
                placeholder="/24 or 0.0.0.255"
                className={`w-32 bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none ${
                  parsedSubnet && !parsedSubnet.valid
                    ? 'border-rose-500/80'
                    : 'border-slate-700/80 focus:border-cyan-500'
                }`}
              />
            )}
          </>
        )}

        <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
          {cliPreview}
        </span>
      </div>

      {value.mode === 'subnet' && parsedSubnet && !parsedSubnet.valid && (
        <div className="pl-14 text-[11px] text-rose-400">{parsedSubnet.error}</div>
      )}
    </div>
  );
};

// ============================================================================
// 5. CATEGORIES, SIDEBAR NAVIGATION & PRESETS
// ============================================================================

const CATEGORIES: CategoryMeta[] = [
  { id: 'acls', label: 'Access Control Lists', icon: Shield, accent: 'text-cyan-400' },
  { id: 'vlans', label: 'VLANs & Switching', icon: Layers, accent: 'text-emerald-400' },
  { id: 'interfaces', label: 'L3 Interfaces & SVI', icon: Network, accent: 'text-sky-400' },
  { id: 'routing', label: 'Routing', icon: Route, accent: 'text-violet-400' },
  { id: 'nat', label: 'NAT / PAT', icon: Globe, accent: 'text-amber-400' },
  { id: 'security', label: 'Device Security & SSH', icon: Lock, accent: 'text-rose-400' },
  { id: 'ipv6', label: 'IPv6 Addressing & Routing', icon: Globe, accent: 'text-teal-400' },
  { id: 'stp', label: 'STP & L2 Protection', icon: ShieldCheck, accent: 'text-lime-400' },
  { id: 'hsrp_dhcp', label: 'HSRP & DHCP Server', icon: Server, accent: 'text-indigo-400' },
  { id: 'mgmt_aaa', label: 'Management & AAA', icon: KeyRound, accent: 'text-fuchsia-400' },
];

const NAV_TEMPLATES: TemplateNavItem[] = [
  // Category 1: ACLs
  {
    id: 'acl-dmz',
    categoryId: 'acls',
    title: 'Access Control List (ACL) Builder',
    shortTitle: 'DMZ Web & SSH (Extended)',
    description: 'Multi-rule Standard & Extended ACL builder with sequence numbers, remarks, wildcard conversion, and interface binding.',
    builder: 'acl',
    aclPreset: 'dmz',
  },
  {
    id: 'acl-vty',
    categoryId: 'acls',
    title: 'Access Control List (ACL) Builder',
    shortTitle: 'VTY Management (Standard)',
    description: 'Standard ACL preset for restricting SSH/VTY management access to NOC jumpboxes.',
    builder: 'acl',
    aclPreset: 'vty',
  },
  // Category 2: VLANs & Switching (4 direct links to the 4-Tab Suite)
  {
    id: 'vlan-create',
    categoryId: 'vlans',
    title: 'VLANs & Switchport Suite',
    shortTitle: 'Create VLAN(s)',
    description: 'Create single or bulk VLAN ranges (1–4094) with reserved VLAN warnings and naming.',
    builder: 'vlan',
    vlanTab: 'create',
  },
  {
    id: 'vlan-access',
    categoryId: 'vlans',
    title: 'VLANs & Switchport Suite',
    shortTitle: 'Access Port & Port-Security',
    description: 'Configure access/voice VLANs, PortFast, BPDU Guard, and MAC Port Security.',
    builder: 'vlan',
    vlanTab: 'access',
  },
  {
    id: 'vlan-trunk',
    categoryId: 'vlans',
    title: 'VLANs & Switchport Suite',
    shortTitle: '802.1Q Trunk Port',
    description: 'Configure dot1q encapsulation, allowed VLAN pruning, DTP nonegotiate, and native VLAN.',
    builder: 'vlan',
    vlanTab: 'trunk',
  },
  {
    id: 'vlan-etherchannel',
    categoryId: 'vlans',
    title: 'VLANs & Switchport Suite',
    shortTitle: 'EtherChannel (LACP/PAgP)',
    description: 'Bundle physical switchports into a Layer 2 Port-channel with LACP, PAgP, or static mode.',
    builder: 'vlan',
    vlanTab: 'etherchannel',
  },
  // Category 3: Layer 3 Interfaces & SVI
  {
    id: 'l3-routed',
    categoryId: 'interfaces',
    title: 'Layer 3 Interfaces & SVI Builder',
    shortTitle: 'Routed Interface (L3)',
    description: 'Configure routed interfaces with IPv4 CIDR-to-mask conversion, secondary IPs, and DHCP relay helpers.',
    builder: 'l3',
    l3Preset: 'routed',
  },
  {
    id: 'l3-svi',
    categoryId: 'interfaces',
    title: 'Layer 3 Interfaces & SVI Builder',
    shortTitle: 'SVI & DHCP Relay (Helper)',
    description: 'Configure Switched Virtual Interfaces (interface Vlan<id>) with gateway IP and ip helper-address.',
    builder: 'l3',
    l3Preset: 'svi',
  },
  // Category 4: Routing (5-Tab Suite)
  {
    id: 'routing-static',
    categoryId: 'routing',
    title: 'Routing Suite — Static, OSPF, OSPFv3, EIGRP & BGP',
    shortTitle: 'Static & Default Routes',
    description: 'Configure static, floating static, and default IPv4 routes with CIDR-to-mask conversion.',
    builder: 'routing',
    routingTab: 'static',
  },
  {
    id: 'routing-ospf',
    categoryId: 'routing',
    title: 'Routing Suite — Static, OSPF, OSPFv3, EIGRP & BGP',
    shortTitle: 'OSPFv2 (Dual-Mode)',
    description: 'Configure OSPFv2 Global Process (passive-interface, networks, default-originate) and per-interface tuning (point-to-point, priority, timers, MD5).',
    builder: 'routing',
    routingTab: 'ospf',
  },
  {
    id: 'routing-ospfv3',
    categoryId: 'routing',
    title: 'Routing Suite — Static, OSPF, OSPFv3, EIGRP & BGP',
    shortTitle: 'OSPFv3 (IPv6)',
    description: 'Configure IPv6 dynamic routing with auto-prepended ipv6 unicast-routing, 32-bit router-id, and per-interface area/point-to-point bindings.',
    builder: 'routing',
    routingTab: 'ospfv3',
  },
  {
    id: 'routing-eigrp',
    categoryId: 'routing',
    title: 'Routing Suite — Static, OSPF, OSPFv3, EIGRP & BGP',
    shortTitle: 'EIGRP (Classic & Named)',
    description: 'Configure Classic or Named Mode EIGRP with CIDR-to-wildcard networks, af-interface passive controls, and stub router options.',
    builder: 'routing',
    routingTab: 'eigrp',
  },
  {
    id: 'routing-bgp',
    categoryId: 'routing',
    title: 'Routing Suite — Static, OSPF, OSPFv3, EIGRP & BGP',
    shortTitle: 'BGP Peering',
    description: 'Configure iBGP/eBGP peering with update-source, next-hop-self, ebgp-multihop, and advertised networks.',
    builder: 'routing',
    routingTab: 'bgp',
  },
  // Category 5: NAT / PAT (2-Tab Suite)
  {
    id: 'nat-pat',
    categoryId: 'nat',
    title: 'NAT / PAT Suite',
    shortTitle: 'PAT (NAT Overload)',
    description: 'Auto-generate matching Standard ACL, PAT overload rule, and inside/outside interface tagging.',
    builder: 'nat',
    natTab: 'pat',
  },
  {
    id: 'nat-static',
    categoryId: 'nat',
    title: 'NAT / PAT Suite',
    shortTitle: 'Static 1-to-1 & Port Forward',
    description: 'Configure Static 1:1 NAT or TCP/UDP port forwarding rules with optional extendable flag and interface tagging.',
    builder: 'nat',
    natTab: 'static',
  },
  // Category 6: Device Security & SSH
  {
    id: 'sec-ssh',
    categoryId: 'security',
    title: 'Device Security & SSHv2 Hardening',
    shortTitle: 'SSHv2 & Hardening',
    description: 'Harden management plane with hostname, domain, local admin secret, 2048/4096-bit RSA, SSHv2, and VTY lockdown.',
    builder: 'security',
  },
  // Category 7: IPv6 Addressing & Static Routing
  {
    id: 'ipv6-interface',
    categoryId: 'ipv6',
    title: 'IPv6 Addressing & Static Routing',
    shortTitle: 'Interface IPv6 (EUI-64 / LL)',
    description: 'Configure ipv6 unicast-routing, Global Unicast IPv6 prefixes, optional EUI-64, and custom FE80:: Link-Local addresses.',
    builder: 'ipv6',
    ipv6Tab: 'interface',
  },
  {
    id: 'ipv6-static',
    categoryId: 'ipv6',
    title: 'IPv6 Addressing & Static Routing',
    shortTitle: 'IPv6 Static & Default Routes',
    description: 'Build IPv6 static and default (::/0) routes with automatic exit-interface enforcement for FE80:: link-local next-hops.',
    builder: 'ipv6',
    ipv6Tab: 'static',
  },
  // Category 8: Spanning Tree & Layer 2 Protection
  {
    id: 'stp-root',
    categoryId: 'stp',
    title: 'Spanning Tree (Rapid PVST+) & L2 Protection',
    shortTitle: 'STP Root Bridge',
    description: 'Configure Rapid PVST+, Root Bridge primary/secondary/priority (4096 increments), and global PortFast/BPDU Guard.',
    builder: 'stp',
    stpTab: 'root',
  },
  {
    id: 'stp-snooping',
    categoryId: 'stp',
    title: 'Spanning Tree (Rapid PVST+) & L2 Protection',
    shortTitle: 'DHCP Snooping & DAI',
    description: 'Protect access VLANs with DHCP Snooping, Dynamic ARP Inspection (DAI), trusted uplinks, and Option 82 control.',
    builder: 'stp',
    stpTab: 'snooping_dai',
  },
  {
    id: 'stp-discovery',
    categoryId: 'stp',
    title: 'Spanning Tree (Rapid PVST+) & L2 Protection',
    shortTitle: 'Discovery (CDP & LLDP)',
    description: 'Control global and per-interface CDP and LLDP neighbor discovery with edge-port hardening presets.',
    builder: 'stp',
    stpTab: 'discovery',
  },
  // Category 9: HSRP & IOS DHCP Server
  {
    id: 'hsrp-fhrp',
    categoryId: 'hsrp_dhcp',
    title: 'HSRP (FHRP) & IOS DHCP Server',
    shortTitle: 'HSRP v2 Redundancy',
    description: 'Configure HSRPv2 virtual gateway, Active/Standby priority, preempt, and uplink interface tracking.',
    builder: 'hsrp_dhcp',
    hsrpDhcpTab: 'hsrp',
  },
  {
    id: 'dhcp-server',
    categoryId: 'hsrp_dhcp',
    title: 'HSRP (FHRP) & IOS DHCP Server',
    shortTitle: 'IOS DHCP Server',
    description: 'Configure IOS DHCP excluded ranges, address pools (CIDR to mask), default-router, DNS, and lease timers.',
    builder: 'hsrp_dhcp',
    hsrpDhcpTab: 'dhcp',
  },
  // Category 10: Management Services & AAA
  {
    id: 'mgmt-ntp-syslog-snmp',
    categoryId: 'mgmt_aaa',
    title: 'Management Services & AAA',
    shortTitle: 'NTP, Syslog & SNMP',
    description: 'Configure NTP time sync, Syslog severity traps with millisecond timestamps, and SNMPv2c or SNMPv3 (AES-128).',
    builder: 'mgmt_aaa',
    mgmtAaaTab: 'ntp_syslog_snmp',
  },
  {
    id: 'mgmt-aaa',
    categoryId: 'mgmt_aaa',
    title: 'Management Services & AAA',
    shortTitle: 'AAA (TACACS+ & RADIUS)',
    description: 'Configure aaa new-model, modern TACACS+/RADIUS server blocks, server groups, and local-fallback method lists.',
    builder: 'mgmt_aaa',
    mgmtAaaTab: 'aaa',
  },
];

// ============================================================================
// 6. BUILDER GENERATORS & VALIDATORS
// ============================================================================

function getAclPreset(preset: 'dmz' | 'vty'): AclState {
  if (preset === 'vty') {
    return {
      kind: 'standard',
      isNamed: true,
      identifier: 'VTY_MGMT_IN',
      useSeqNumbers: true,
      applyToInterface: false,
      iface: 'GigabitEthernet0/0',
      direction: 'in',
      rules: [
        {
          id: uid(),
          seq: '10',
          remark: 'Permit NOC jumpbox',
          action: 'permit',
          protocol: 'ip',
          src: { mode: 'host', ip: '10.99.0.15', cidrOrWildcard: '' },
          dst: { mode: 'any', ip: '', cidrOrWildcard: '' },
          dstPort: { operator: '', port1: '', port2: '' },
          showSrcPort: false,
          srcPort: { operator: '', port1: '', port2: '' },
          established: false,
          log: false,
        },
        {
          id: uid(),
          seq: '20',
          remark: 'Permit NetOps subnet',
          action: 'permit',
          protocol: 'ip',
          src: { mode: 'subnet', ip: '10.99.10.0/24', cidrOrWildcard: '/24' },
          dst: { mode: 'any', ip: '', cidrOrWildcard: '' },
          dstPort: { operator: '', port1: '', port2: '' },
          showSrcPort: false,
          srcPort: { operator: '', port1: '', port2: '' },
          established: false,
          log: false,
        },
        {
          id: uid(),
          seq: '30',
          remark: 'Log all unauthorized VTY attempts',
          action: 'deny',
          protocol: 'ip',
          src: { mode: 'any', ip: '', cidrOrWildcard: '' },
          dst: { mode: 'any', ip: '', cidrOrWildcard: '' },
          dstPort: { operator: '', port1: '', port2: '' },
          showSrcPort: false,
          srcPort: { operator: '', port1: '', port2: '' },
          established: false,
          log: true,
        },
      ],
    };
  }

  return {
    kind: 'extended',
    isNamed: true,
    identifier: 'DMZ_WEB_IN',
    useSeqNumbers: true,
    applyToInterface: true,
    iface: 'GigabitEthernet0/1',
    direction: 'in',
    rules: [
      {
        id: uid(),
        seq: '10',
        remark: 'Allow HTTPS to DMZ Web Farm',
        action: 'permit',
        protocol: 'tcp',
        src: { mode: 'any', ip: '', cidrOrWildcard: '' },
        dst: { mode: 'subnet', ip: '172.16.50.0/24', cidrOrWildcard: '/24' },
        dstPort: { operator: 'eq', port1: '443', port2: '' },
        showSrcPort: false,
        srcPort: { operator: '', port1: '', port2: '' },
        established: false,
        log: false,
      },
      {
        id: uid(),
        seq: '20',
        remark: 'Allow SSH from Admin VLAN',
        action: 'permit',
        protocol: 'tcp',
        src: { mode: 'subnet', ip: '10.99.0.0/24', cidrOrWildcard: '/24' },
        dst: { mode: 'host', ip: '172.16.50.10', cidrOrWildcard: '' },
        dstPort: { operator: 'eq', port1: '22', port2: '' },
        showSrcPort: false,
        srcPort: { operator: '', port1: '', port2: '' },
        established: false,
        log: true,
      },
      {
        id: uid(),
        seq: '30',
        remark: 'Explicit deny and log',
        action: 'deny',
        protocol: 'ip',
        src: { mode: 'any', ip: '', cidrOrWildcard: '' },
        dst: { mode: 'any', ip: '', cidrOrWildcard: '' },
        dstPort: { operator: '', port1: '', port2: '' },
        showSrcPort: false,
        srcPort: { operator: '', port1: '', port2: '' },
        established: false,
        log: true,
      },
    ],
  };
}

function generateAcl(state: AclState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const idVal = networkHelpers.validateAclIdentifier(state.kind, state.isNamed, state.identifier);
  if (!idVal.valid && idVal.error) issues.push(`ACL Identifier: ${idVal.error}`);

  const id = state.identifier.trim() || (state.isNamed ? 'UNNAMED_ACL' : state.kind === 'standard' ? '10' : '100');
  const useModernBlock = state.isNamed || state.useSeqNumbers;
  const config: string[] = [];

  if (useModernBlock) {
    config.push(`ip access-list ${state.kind} ${id}`);
  }

  state.rules.forEach((r, idx) => {
    const label = `ACE #${idx + 1}`;
    if (r.src.mode === 'host' && !networkHelpers.isValidIPv4(r.src.ip)) {
      issues.push(`${label}: Invalid source host IP.`);
    }
    if (r.src.mode === 'subnet') {
      const p = networkHelpers.parseTargetSubnet(r.src.ip, r.src.cidrOrWildcard);
      if (!p.valid) issues.push(`${label} Source: ${p.error}`);
    }
    if (state.kind === 'extended') {
      if (r.dst.mode === 'host' && !networkHelpers.isValidIPv4(r.dst.ip)) {
        issues.push(`${label}: Invalid destination host IP.`);
      }
      if (r.dst.mode === 'subnet') {
        const p = networkHelpers.parseTargetSubnet(r.dst.ip, r.dst.cidrOrWildcard);
        if (!p.valid) issues.push(`${label} Dest: ${p.error}`);
      }
      if (r.protocol === 'tcp' || r.protocol === 'udp') {
        const checkP = (pc: AclPortConfig, side: string) => {
          if (!pc.operator) return;
          const p1 = networkHelpers.validatePort(pc.port1);
          if (!p1.valid) issues.push(`${label} ${side} Port: ${p1.error}`);
          if (pc.operator === 'range') {
            const p2 = networkHelpers.validatePort(pc.port2);
            if (!p2.valid) issues.push(`${label} ${side} End Port: ${p2.error}`);
          }
        };
        checkP(r.dstPort, 'Dst');
        if (r.showSrcPort) checkP(r.srcPort, 'Src');
      }
    }

    const seq = state.useSeqNumbers && r.seq.trim() ? `${r.seq.trim()} ` : '';
    const srcStr = networkHelpers.formatCiscoTarget(r.src);

    if (r.remark.trim()) {
      config.push(useModernBlock ? ` remark ${r.remark.trim()}` : `access-list ${id} remark ${r.remark.trim()}`);
    }

    if (state.kind === 'standard') {
      const logStr = r.log ? ' log' : '';
      const ruleBody = `${r.action} ${srcStr}${logStr}`;
      config.push(useModernBlock ? ` ${seq}${ruleBody}` : `access-list ${id} ${ruleBody}`);
    } else {
      const dstStr = networkHelpers.formatCiscoTarget(r.dst);
      const isL4 = r.protocol === 'tcp' || r.protocol === 'udp';
      const fmtPort = (pc: AclPortConfig) => {
        if (!pc.operator) return '';
        return pc.operator === 'range'
          ? ` range ${pc.port1.trim() || '<start>'} ${pc.port2.trim() || '<end>'}`
          : ` ${pc.operator} ${pc.port1.trim() || '<port>'}`;
      };
      const sp = isL4 && r.showSrcPort ? fmtPort(r.srcPort) : '';
      const dp = isL4 ? fmtPort(r.dstPort) : '';
      const est = r.protocol === 'tcp' && r.established ? ' established' : '';
      const logStr = r.log ? ' log' : '';
      const ruleBody = `${r.action} ${r.protocol} ${srcStr}${sp} ${dstStr}${dp}${est}${logStr}`;
      config.push(useModernBlock ? ` ${seq}${ruleBody}` : `access-list ${id} ${ruleBody}`);
    }
  });

  if (useModernBlock) config.push(' exit');

  if (state.applyToInterface) {
    if (!state.iface.trim() || /\s/.test(state.iface.trim())) {
      issues.push('Apply to Interface: Valid interface name is required.');
    }
    config.push('!');
    config.push(`interface ${state.iface.trim() || '<interface>'}`);
    config.push(` ip access-group ${id} ${state.direction}`);
    config.push(' exit');
  }

  const verification = [
    `show access-lists ${id}`,
    state.applyToInterface
      ? `show ip interface ${state.iface.trim() || '<interface>'}`
      : 'show ip interface brief',
  ];

  const rollback: string[] = [];
  if (state.applyToInterface) {
    rollback.push(`interface ${state.iface.trim() || '<interface>'}`);
    rollback.push(` no ip access-group ${id} ${state.direction}`);
    rollback.push(' exit');
  }
  rollback.push(useModernBlock ? `no ip access-list ${state.kind} ${id}` : `no access-list ${id}`);

  return { cli: { config, verification, rollback }, issues };
}

function generateVlanSuite(state: VlanSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'create') {
    const vRes = networkHelpers.validateVlanList(state.createIds);
    if (!vRes.valid && vRes.error) issues.push(`VLAN ID(s): ${vRes.error}`);
    const ids = state.createIds.trim() || '10';
    const isMulti = ids.includes(',') || ids.includes('-');

    config.push(`vlan ${ids}`);
    if (!isMulti && state.createName.trim()) {
      config.push(` name ${state.createName.trim().replace(/\s+/g, '_')}`);
    }
    if (state.createStateActive) {
      config.push(' state active');
      config.push(' no shutdown');
    }
    config.push(' exit');

    verification.push('show vlan brief', `show vlan id ${ids}`);
    rollback.push(`no vlan ${ids}`);
  } else if (state.activeTab === 'access') {
    const iface = state.accessIface.trim() || 'GigabitEthernet1/0/1';
    if (!state.accessIface.trim()) issues.push('Interface is required.');
    const vRes = networkHelpers.validateVlanId(state.accessVlan);
    if (!vRes.valid && vRes.error) issues.push(`Access VLAN: ${vRes.error}`);
    if (state.accessVoiceVlan.trim()) {
      const vvRes = networkHelpers.validateVlanId(state.accessVoiceVlan);
      if (!vvRes.valid && vvRes.error) issues.push(`Voice VLAN: ${vvRes.error}`);
    }
    if (state.accessPortSecEnabled) {
      const m = Number(state.accessPortSecMax);
      if (!/^\d+$/.test(state.accessPortSecMax.trim()) || m < 1 || m > 4097) {
        issues.push('Port Security Max MACs must be 1–4097.');
      }
    }

    const ifCmd = state.accessIsRange ? `interface range ${iface}` : `interface ${iface}`;
    config.push(ifCmd);
    if (state.accessDesc.trim()) config.push(` description ${state.accessDesc.trim()}`);
    config.push(' switchport mode access');
    config.push(` switchport access vlan ${state.accessVlan.trim() || '10'}`);
    if (state.accessVoiceVlan.trim()) {
      config.push(` switchport voice vlan ${state.accessVoiceVlan.trim()}`);
    }
    if (state.accessPortfast) config.push(' spanning-tree portfast');
    if (state.accessBpduguard) config.push(' spanning-tree bpduguard enable');
    if (state.accessPortSecEnabled) {
      config.push(' switchport port-security');
      config.push(` switchport port-security maximum ${state.accessPortSecMax.trim() || '2'}`);
      config.push(` switchport port-security violation ${state.accessPortSecViolation}`);
      if (state.accessPortSecSticky) config.push(' switchport port-security mac-address sticky');
    }
    config.push(' no shutdown');
    config.push(' exit');

    verification.push(
      `show interfaces ${iface} switchport`,
      ...(state.accessPortSecEnabled ? [`show port-security interface ${iface}`] : []),
      `show spanning-tree interface ${iface} detail`
    );

    rollback.push(ifCmd);
    if (state.accessPortSecEnabled) {
      if (state.accessPortSecSticky) rollback.push(' no switchport port-security mac-address sticky');
      rollback.push(' no switchport port-security violation');
      rollback.push(' no switchport port-security maximum');
      rollback.push(' no switchport port-security');
    }
    if (state.accessBpduguard) rollback.push(' no spanning-tree bpduguard enable');
    if (state.accessPortfast) rollback.push(' no spanning-tree portfast');
    if (state.accessVoiceVlan.trim()) rollback.push(' no switchport voice vlan');
    rollback.push(' no switchport access vlan');
    rollback.push(' no switchport mode access');
    if (state.accessDesc.trim()) rollback.push(' no description');
    rollback.push(' exit');
  } else if (state.activeTab === 'trunk') {
    const iface = state.trunkIface.trim() || 'TenGigabitEthernet1/0/1';
    if (!state.trunkIface.trim()) issues.push('Interface is required.');
    if (state.trunkAllowedMode !== 'all') {
      const aRes = networkHelpers.validateVlanList(state.trunkAllowedList);
      if (!aRes.valid && aRes.error) issues.push(`Allowed VLANs: ${aRes.error}`);
    }
    if (state.trunkNativeVlan.trim()) {
      const nRes = networkHelpers.validateVlanId(state.trunkNativeVlan);
      if (!nRes.valid && nRes.error) issues.push(`Native VLAN: ${nRes.error}`);
    }

    const ifCmd = state.trunkIsRange ? `interface range ${iface}` : `interface ${iface}`;
    config.push(ifCmd);
    if (state.trunkDesc.trim()) config.push(` description ${state.trunkDesc.trim()}`);
    if (state.trunkDot1q) config.push(' switchport trunk encapsulation dot1q');
    config.push(' switchport mode trunk');
    if (state.trunkNonegotiate) config.push(' switchport nonegotiate');
    if (state.trunkAllowedMode === 'all') {
      config.push(' switchport trunk allowed vlan all');
    } else if (state.trunkAllowedMode === 'set') {
      config.push(` switchport trunk allowed vlan ${state.trunkAllowedList.trim() || '10,20'}`);
    } else {
      config.push(` switchport trunk allowed vlan ${state.trunkAllowedMode} ${state.trunkAllowedList.trim() || '10'}`);
    }
    if (state.trunkNativeVlan.trim()) {
      config.push(` switchport trunk native vlan ${state.trunkNativeVlan.trim()}`);
    }
    config.push(' no shutdown');
    config.push(' exit');

    verification.push('show interfaces trunk', `show interfaces ${iface} switchport`);

    rollback.push(ifCmd);
    if (state.trunkNativeVlan.trim()) rollback.push(' no switchport trunk native vlan');
    rollback.push(' no switchport trunk allowed vlan');
    if (state.trunkNonegotiate) rollback.push(' no switchport nonegotiate');
    rollback.push(' no switchport mode trunk');
    if (state.trunkDot1q) rollback.push(' no switchport trunk encapsulation');
    if (state.trunkDesc.trim()) rollback.push(' no description');
    rollback.push(' exit');
  } else {
    // Tab D: EtherChannel
    const members = state.ecMembers.trim() || 'GigabitEthernet1/0/1-4';
    const poId = state.ecId.trim() || '1';
    if (!state.ecMembers.trim()) issues.push('Member interface range is required.');
    if (!/^\d+$/.test(poId) || Number(poId) < 1 || Number(poId) > 64) {
      issues.push('Port-channel ID must be between 1 and 64.');
    }
    if (state.ecPortType === 'trunk') {
      if (state.ecTrunkAllowedMode !== 'all') {
        const aRes = networkHelpers.validateVlanList(state.ecTrunkAllowedList);
        if (!aRes.valid && aRes.error) issues.push(`Allowed VLANs: ${aRes.error}`);
      }
      if (state.ecTrunkNativeVlan.trim()) {
        const nRes = networkHelpers.validateVlanId(state.ecTrunkNativeVlan);
        if (!nRes.valid && nRes.error) issues.push(`Native VLAN: ${nRes.error}`);
      }
    } else {
      const aRes = networkHelpers.validateVlanId(state.ecAccessVlan);
      if (!aRes.valid && aRes.error) issues.push(`Access VLAN: ${aRes.error}`);
    }

    config.push(`interface range ${members}`);
    if (state.ecPortType === 'trunk') {
      if (state.ecTrunkDot1q) config.push(' switchport trunk encapsulation dot1q');
      config.push(' switchport mode trunk');
    } else {
      config.push(' switchport mode access');
      config.push(` switchport access vlan ${state.ecAccessVlan.trim() || '10'}`);
    }
    config.push(` channel-group ${poId} mode ${state.ecMode}`);
    config.push(' no shutdown');
    config.push(' exit');
    config.push('!');
    config.push(`interface Port-channel${poId}`);
    if (state.ecPortType === 'trunk') {
      if (state.ecTrunkDot1q) config.push(' switchport trunk encapsulation dot1q');
      config.push(' switchport mode trunk');
      if (state.ecTrunkAllowedMode === 'all') {
        config.push(' switchport trunk allowed vlan all');
      } else if (state.ecTrunkAllowedMode === 'set') {
        config.push(` switchport trunk allowed vlan ${state.ecTrunkAllowedList.trim() || '10,20'}`);
      } else {
        config.push(` switchport trunk allowed vlan ${state.ecTrunkAllowedMode} ${state.ecTrunkAllowedList.trim() || '10'}`);
      }
      if (state.ecTrunkNativeVlan.trim()) {
        config.push(` switchport trunk native vlan ${state.ecTrunkNativeVlan.trim()}`);
      }
    } else {
      config.push(' switchport mode access');
      config.push(` switchport access vlan ${state.ecAccessVlan.trim() || '10'}`);
      if (state.ecAccessVoiceVlan.trim()) config.push(` switchport voice vlan ${state.ecAccessVoiceVlan.trim()}`);
      if (state.ecAccessPortfast) config.push(' spanning-tree portfast');
    }
    config.push(' no shutdown');
    config.push(' exit');

    verification.push('show etherchannel summary', `show interfaces Port-channel${poId}`);
    if (state.ecMode === 'active' || state.ecMode === 'passive') {
      verification.push('show lacp neighbor');
    } else if (state.ecMode === 'desirable' || state.ecMode === 'auto') {
      verification.push('show pagp neighbor');
    }

    rollback.push(`interface range ${members}`);
    rollback.push(` no channel-group ${poId}`);
    rollback.push(' exit');
    rollback.push(`no interface Port-channel${poId}`);
  }

  return { cli: { config, verification, rollback }, issues };
}

function generateL3Interface(state: L3InterfaceState): { cli: GeneratedCLI; issues: string[]; primaryInfo: ParsedCIDR } {
  const issues: string[] = [];
  const iface = state.iface.trim() || 'GigabitEthernet0/0';
  if (!state.iface.trim() || /\s/.test(state.iface.trim())) {
    issues.push('Valid interface name is required.');
  }

  const isSvi = /^vlan\d+$/i.test(iface);
  const isLoopback = /^loopback\d+$/i.test(iface);

  const primaryCidrInput = state.primaryIp.includes('/')
    ? state.primaryIp.trim()
    : `${state.primaryIp.trim()}/${state.primaryPrefix.replace('/', '')}`;
  const primaryInfo = networkHelpers.parseCIDR(primaryCidrInput);
  if (!primaryInfo.valid) issues.push(`Primary IP: ${primaryInfo.error}`);

  let secInfo: ParsedCIDR | null = null;
  if (state.useSecondary) {
    const secCidrInput = state.secondaryIp.includes('/')
      ? state.secondaryIp.trim()
      : `${state.secondaryIp.trim()}/${state.secondaryPrefix.replace('/', '')}`;
    secInfo = networkHelpers.parseCIDR(secCidrInput);
    if (!secInfo.valid) issues.push(`Secondary IP: ${secInfo.error}`);
  }

  state.helpers.forEach((h, i) => {
    if (!networkHelpers.isValidIPv4(h.ip)) {
      issues.push(`IP Helper #${i + 1}: Invalid IPv4 address.`);
    }
  });

  const config: string[] = [`interface ${iface}`];
  if (!isSvi && !isLoopback && state.noSwitchport) {
    config.push(' no switchport');
  }
  if (state.description.trim()) {
    config.push(` description ${state.description.trim()}`);
  }
  config.push(
    ` ip address ${primaryInfo.valid ? `${primaryInfo.ip} ${primaryInfo.subnetMask}` : '<ip> <mask>'}`
  );
  if (state.useSecondary && secInfo) {
    config.push(
      ` ip address ${secInfo.valid ? `${secInfo.ip} ${secInfo.subnetMask}` : '<ip> <mask>'} secondary`
    );
  }
  state.helpers.forEach((h) => {
    if (h.ip.trim()) config.push(` ip helper-address ${h.ip.trim()}`);
  });
  config.push(state.noShutdown ? ' no shutdown' : ' shutdown');
  config.push(' exit');

  const verification = [
    'show ip interface brief',
    `show ip interface ${iface}`,
    `show interfaces ${iface}`,
    ...(isSvi ? [`show vlan id ${iface.replace(/^vlan/i, '')}`] : []),
  ];

  const rollback: string[] = [`interface ${iface}`];
  state.helpers.forEach((h) => {
    if (h.ip.trim()) rollback.push(` no ip helper-address ${h.ip.trim()}`);
  });
  if (state.useSecondary && secInfo?.valid) {
    rollback.push(` no ip address ${secInfo.ip} ${secInfo.subnetMask} secondary`);
  }
  rollback.push(' no ip address');
  if (state.description.trim()) rollback.push(' no description');
  rollback.push(' shutdown');
  rollback.push(' exit');
  if (isSvi) rollback.push(`! Optional: no interface ${iface}`);

  return { cli: { config, verification, rollback }, issues, primaryInfo };
}

// --- Category 4: Routing Suite Generator ---
function generateRoutingSuite(state: RoutingSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'static') {
    state.staticRoutes.forEach((r, idx) => {
      const label = `Route #${idx + 1}`;
      const parsed = networkHelpers.parseCIDR(r.destination);
      if (!parsed.valid) issues.push(`${label} Destination: ${parsed.error}`);

      const nh = r.nextHop.trim();
      const ex = r.exitIface.trim();
      if (!nh && !ex) {
        issues.push(`${label}: Provide a Next-Hop IP and/or Exit Interface.`);
      }
      if (nh && !networkHelpers.isValidIPv4(nh)) {
        issues.push(`${label}: Invalid Next-Hop IPv4 address.`);
      }
      if (r.ad.trim()) {
        const adNum = Number(r.ad.trim());
        if (!/^\d+$/.test(r.ad.trim()) || adNum < 1 || adNum > 255) {
          issues.push(`${label}: Admin Distance must be 1–255.`);
        }
      }
      if (r.name.trim() && /\s/.test(r.name.trim())) {
        issues.push(`${label}: Route name cannot contain spaces.`);
      }

      const netStr = parsed.valid ? `${parsed.networkAddress} ${parsed.subnetMask}` : '<network> <mask>';
      const targetParts = [ex, nh].filter(Boolean).join(' ') || '<next-hop>';
      const adStr = r.ad.trim() ? ` ${r.ad.trim()}` : '';
      const nameStr = r.name.trim() ? ` name ${r.name.trim()}` : '';

      config.push(`ip route ${netStr} ${targetParts}${adStr}${nameStr}`);
      rollback.push(`no ip route ${netStr} ${targetParts}`);
    });

    verification.push('show ip route static', 'show ip cef');
  } else if (state.activeTab === 'ospf') {
    const pid = state.ospfPid.trim() || '1';
    if (state.ospfIncludeGlobal) {
      if (!/^\d+$/.test(pid) || Number(pid) < 1 || Number(pid) > 65535) {
        issues.push('OSPFv2 Process ID must be between 1 and 65535.');
      }
      if (state.ospfRouterId.trim() && !networkHelpers.isValidIPv4(state.ospfRouterId)) {
        issues.push('OSPFv2 Router ID must be a valid 32-bit IPv4 address.');
      }
      if (state.ospfRefBandwidth.trim() && (!/^\d+$/.test(state.ospfRefBandwidth.trim()) || Number(state.ospfRefBandwidth) < 1)) {
        issues.push('Reference bandwidth must be a positive integer (Mbps).');
      }

      config.push(`router ospf ${pid}`);
      if (state.ospfRouterId.trim()) config.push(` router-id ${state.ospfRouterId.trim()}`);
      if (state.ospfLogAdjDetail) config.push(' log-adjacency-changes detail');
      if (state.ospfRefBandwidth.trim()) config.push(` auto-cost reference-bandwidth ${state.ospfRefBandwidth.trim()}`);
      if (state.ospfPassiveDefault) {
        config.push(' passive-interface default');
        state.ospfPassiveExceptions.forEach((ex) => {
          if (ex.iface.trim()) config.push(` no passive-interface ${ex.iface.trim()}`);
        });
      } else {
        state.ospfPassiveSpecific.forEach((ps) => {
          if (ps.iface.trim()) config.push(` passive-interface ${ps.iface.trim()}`);
        });
      }

      state.ospfNetworks.forEach((n, idx) => {
        const parsed = networkHelpers.parseCIDR(n.cidr);
        if (!parsed.valid) issues.push(`OSPF Network #${idx + 1}: ${parsed.error}`);
        const area = n.area.trim();
        const areaValid = (/^\d+$/.test(area) && Number(area) >= 0 && Number(area) <= 4294967295) || networkHelpers.isValidIPv4(area);
        if (!areaValid) issues.push(`OSPF Network #${idx + 1}: Invalid Area ID.`);

        const netStmt = parsed.valid ? `${parsed.networkAddress} ${parsed.wildcardMask}` : '<network> <wildcard>';
        config.push(` network ${netStmt} area ${area || '0'}`);
      });

      if (state.ospfDefaultOriginate) {
        config.push(` default-information originate${state.ospfDefaultOriginateAlways ? ' always' : ''}`);
      }
      config.push(' exit');
      rollback.push(`no router ospf ${pid}`);
    }

    // Interface Tuning blocks
    const activeIfaces = state.ospfInterfaces.filter((i) => i.enabled);
    activeIfaces.forEach((item, idx) => {
      const label = `OSPF Interface #${idx + 1}`;
      const ifName = item.iface.trim() || 'GigabitEthernet0/0';
      if (!item.iface.trim()) issues.push(`${label}: Interface name is required.`);

      const effPid = item.useGlobalPid ? pid : item.customPid.trim() || '1';
      if (item.bindProcess && (!/^\d+$/.test(effPid) || Number(effPid) < 1 || Number(effPid) > 65535)) {
        issues.push(`${label}: OSPF Process ID must be 1–65535.`);
      }
      if (item.priority.trim()) {
        const pr = Number(item.priority.trim());
        if (!/^\d+$/.test(item.priority.trim()) || pr < 0 || pr > 255) {
          issues.push(`${label}: Priority must be 0–255.`);
        }
      }
      if (item.cost.trim()) {
        const c = Number(item.cost.trim());
        if (!/^\d+$/.test(item.cost.trim()) || c < 1 || c > 65535) {
          issues.push(`${label}: Cost must be 1–65535.`);
        }
      }
      if (item.helloInterval.trim()) {
        const h = Number(item.helloInterval.trim());
        if (!/^\d+$/.test(item.helloInterval.trim()) || h < 1 || h > 65535) {
          issues.push(`${label}: Hello interval must be 1–65535.`);
        }
      }
      if (item.deadInterval.trim()) {
        const d = Number(item.deadInterval.trim());
        if (!/^\d+$/.test(item.deadInterval.trim()) || d < 1 || d > 65535) {
          issues.push(`${label}: Dead interval must be 1–65535.`);
        }
      }
      if (item.md5Enabled) {
        const kid = Number(item.md5KeyId.trim());
        if (!/^\d+$/.test(item.md5KeyId.trim()) || kid < 1 || kid > 255) {
          issues.push(`${label}: MD5 Key ID must be 1–255.`);
        }
        if (!item.md5Secret.trim()) {
          issues.push(`${label}: MD5 secret key is required.`);
        }
      }

      if (config.length > 0) config.push('!');
      config.push(`interface ${ifName}`);
      if (item.bindProcess) config.push(` ip ospf ${effPid} area ${item.area.trim() || '0'}`);
      if (item.networkType) config.push(` ip ospf network ${item.networkType}`);
      if (item.priority.trim()) config.push(` ip ospf priority ${item.priority.trim()}`);
      if (item.cost.trim()) config.push(` ip ospf cost ${item.cost.trim()}`);
      if (item.helloInterval.trim()) config.push(` ip ospf hello-interval ${item.helloInterval.trim()}`);
      if (item.deadInterval.trim()) config.push(` ip ospf dead-interval ${item.deadInterval.trim()}`);
      if (item.md5Enabled) {
        config.push(' ip ospf authentication message-digest');
        config.push(` ip ospf message-digest-key ${item.md5KeyId.trim() || '1'} md5 ${item.md5Secret.trim() || '<key>'}`);
      }
      config.push(' exit');

      rollback.push(`interface ${ifName}`);
      if (item.md5Enabled) {
        rollback.push(` no ip ospf message-digest-key ${item.md5KeyId.trim() || '1'} md5`);
        rollback.push(' no ip ospf authentication');
      }
      if (item.deadInterval.trim()) rollback.push(' no ip ospf dead-interval');
      if (item.helloInterval.trim()) rollback.push(' no ip ospf hello-interval');
      if (item.cost.trim()) rollback.push(' no ip ospf cost');
      if (item.priority.trim()) rollback.push(' no ip ospf priority');
      if (item.networkType) rollback.push(' no ip ospf network');
      if (item.bindProcess) rollback.push(` no ip ospf ${effPid} area ${item.area.trim() || '0'}`);
      rollback.push(' exit');
    });

    verification.push(
      'show ip ospf neighbor',
      'show ip ospf interface brief',
      'show ip route ospf'
    );
  } else if (state.activeTab === 'ospfv3') {
    const pid = state.ospfv3Pid.trim() || '1';
    if (!/^\d+$/.test(pid) || Number(pid) < 1 || Number(pid) > 65535) {
      issues.push('OSPFv3 Process ID must be 1–65535.');
    }
    if (!networkHelpers.isValidIPv4(state.ospfv3RouterId)) {
      issues.push('OSPFv3 requires a valid 32-bit dotted-decimal Router ID (e.g. 1.1.1.1).');
    }

    config.push('ipv6 unicast-routing', '!', `ipv6 router ospf ${pid}`);
    config.push(` router-id ${state.ospfv3RouterId.trim() || '1.1.1.1'}`);
    if (state.ospfv3RefBandwidth.trim()) {
      config.push(` auto-cost reference-bandwidth ${state.ospfv3RefBandwidth.trim()}`);
    }
    if (state.ospfv3PassiveDefault) {
      config.push(' passive-interface default');
      state.ospfv3PassiveExceptions.forEach((ex) => {
        if (ex.iface.trim()) config.push(` no passive-interface ${ex.iface.trim()}`);
      });
    }
    config.push(' exit');

    state.ospfv3Interfaces.forEach((item, idx) => {
      const ifName = item.iface.trim() || 'GigabitEthernet0/0';
      if (!item.iface.trim()) issues.push(`OSPFv3 Interface #${idx + 1}: Interface name is required.`);
      config.push('!', `interface ${ifName}`);
      if (item.ipv6Enable) config.push(' ipv6 enable');
      config.push(` ipv6 ospf ${pid} area ${item.area.trim() || '0'}`);
      if (item.pointToPoint) config.push(' ipv6 ospf network point-to-point');
      if (item.cost.trim()) config.push(` ipv6 ospf cost ${item.cost.trim()}`);
      if (item.priority.trim()) config.push(` ipv6 ospf priority ${item.priority.trim()}`);
      config.push(' exit');

      rollback.push(`interface ${ifName}`);
      if (item.priority.trim()) rollback.push(' no ipv6 ospf priority');
      if (item.cost.trim()) rollback.push(' no ipv6 ospf cost');
      if (item.pointToPoint) rollback.push(' no ipv6 ospf network point-to-point');
      rollback.push(` no ipv6 ospf ${pid} area ${item.area.trim() || '0'}`);
      rollback.push(' exit');
    });

    rollback.push(`no ipv6 router ospf ${pid}`);
    rollback.push('! Note: Leaving "ipv6 unicast-routing" enabled to avoid disrupting other IPv6 services');

    verification.push(
      'show ipv6 ospf neighbor',
      'show ipv6 route ospf',
      'show ipv6 ospf interface brief'
    );
  } else if (state.activeTab === 'eigrp') {
    const asn = state.eigrpAsn.trim() || '100';
    if (!/^\d+$/.test(asn) || Number(asn) < 1 || Number(asn) > 65535) {
      issues.push('EIGRP AS Number must be between 1 and 65535.');
    }
    if (state.eigrpMode === 'named' && (!state.eigrpInstanceName.trim() || /\s/.test(state.eigrpInstanceName.trim()))) {
      issues.push('EIGRP Virtual Instance Name is required (no spaces).');
    }
    if (state.eigrpRouterId.trim() && !networkHelpers.isValidIPv4(state.eigrpRouterId)) {
      issues.push('EIGRP Router ID must be a valid IPv4 address.');
    }

    const buildStubLine = () => {
      if (!state.eigrpStubEnabled) return null;
      if (state.eigrpStubReceiveOnly) return 'eigrp stub receive-only';
      const flags = [
        state.eigrpStubConnected && 'connected',
        state.eigrpStubSummary && 'summary',
        state.eigrpStubStatic && 'static',
        state.eigrpStubRedistributed && 'redistributed',
      ].filter(Boolean);
      return `eigrp stub ${flags.length > 0 ? flags.join(' ') : 'connected summary'}`;
    };

    const stubLine = buildStubLine();

    if (state.eigrpMode === 'classic') {
      config.push(`router eigrp ${asn}`);
      if (state.eigrpRouterId.trim()) config.push(` eigrp router-id ${state.eigrpRouterId.trim()}`);
      if (state.eigrpNoAutoSummary) config.push(' no auto-summary');
      state.eigrpNetworks.forEach((n, idx) => {
        const p = networkHelpers.parseCIDR(n.cidr);
        if (!p.valid) issues.push(`EIGRP Network #${idx + 1}: ${p.error}`);
        config.push(` network ${p.valid ? `${p.networkAddress} ${p.wildcardMask}` : '<network> <wildcard>'}`);
      });
      if (state.eigrpPassiveDefault) {
        config.push(' passive-interface default');
        state.eigrpPassiveExceptions.forEach((ex) => {
          if (ex.iface.trim()) config.push(` no passive-interface ${ex.iface.trim()}`);
        });
      } else {
        state.eigrpPassiveSpecific.forEach((ps) => {
          if (ps.iface.trim()) config.push(` passive-interface ${ps.iface.trim()}`);
        });
      }
      if (stubLine) config.push(` ${stubLine}`);
      config.push(' exit');
      rollback.push(`no router eigrp ${asn}`);
    } else {
      const inst = state.eigrpInstanceName.trim() || 'CORP_EIGRP';
      config.push(`router eigrp ${inst}`);
      config.push(` address-family ipv4 unicast autonomous-system ${asn}`);
      if (state.eigrpRouterId.trim()) config.push(`  eigrp router-id ${state.eigrpRouterId.trim()}`);
      state.eigrpNetworks.forEach((n, idx) => {
        const p = networkHelpers.parseCIDR(n.cidr);
        if (!p.valid) issues.push(`EIGRP Network #${idx + 1}: ${p.error}`);
        config.push(`  network ${p.valid ? `${p.networkAddress} ${p.wildcardMask}` : '<network> <wildcard>'}`);
      });
      if (state.eigrpPassiveDefault) {
        config.push('  af-interface default', '   passive-interface', '   exit-af-interface');
        state.eigrpPassiveExceptions.forEach((ex) => {
          if (ex.iface.trim()) {
            config.push(`  af-interface ${ex.iface.trim()}`, '   no passive-interface', '   exit-af-interface');
          }
        });
      } else {
        state.eigrpPassiveSpecific.forEach((ps) => {
          if (ps.iface.trim()) {
            config.push(`  af-interface ${ps.iface.trim()}`, '   passive-interface', '   exit-af-interface');
          }
        });
      }
      if (stubLine) config.push(`  ${stubLine}`);
      config.push('  exit-address-family', ' exit');
      rollback.push(`no router eigrp ${inst}`);
    }

    verification.push(
      'show ip eigrp neighbors',
      'show ip eigrp topology',
      'show ip route eigrp'
    );
  } else {
    // Tab 5: BGP
    const localAsRes = networkHelpers.validateASN(state.bgpLocalAs);
    if (!localAsRes.valid && localAsRes.error) issues.push(`Local AS: ${localAsRes.error}`);
    if (state.bgpRouterId.trim() && !networkHelpers.isValidIPv4(state.bgpRouterId)) {
      issues.push('BGP Router ID must be a valid IPv4 address.');
    }

    const localAs = state.bgpLocalAs.trim() || '65001';
    config.push(`router bgp ${localAs}`);
    if (state.bgpRouterId.trim()) config.push(` bgp router-id ${state.bgpRouterId.trim()}`);
    if (state.bgpLogNeighborChanges) config.push(' bgp log-neighbor-changes');

    state.bgpNeighbors.forEach((nb, idx) => {
      const label = `Neighbor #${idx + 1}`;
      if (!networkHelpers.isValidIPv4(nb.ip)) issues.push(`${label}: Invalid Neighbor IP.`);
      const rAs = networkHelpers.validateASN(nb.remoteAs);
      if (!rAs.valid && rAs.error) issues.push(`${label} Remote AS: ${rAs.error}`);

      const nip = nb.ip.trim() || '<neighbor-ip>';
      config.push(` neighbor ${nip} remote-as ${nb.remoteAs.trim() || '<remote-as>'}`);
      if (nb.description.trim()) config.push(` neighbor ${nip} description ${nb.description.trim()}`);
      if (nb.useUpdateSource) config.push(` neighbor ${nip} update-source ${nb.updateSourceIface.trim() || 'Loopback0'}`);
      if (nb.nextHopSelf) config.push(` neighbor ${nip} next-hop-self`);
      if (nb.useEbgpMultihop) config.push(` neighbor ${nip} ebgp-multihop ${nb.ebgpMultihopTtl.trim() || '2'}`);
    });

    state.bgpNetworks.forEach((net, idx) => {
      const parsed = networkHelpers.parseCIDR(net.cidr);
      if (!parsed.valid) issues.push(`Advertised Network #${idx + 1}: ${parsed.error}`);
      config.push(
        ` network ${parsed.valid ? `${parsed.networkAddress} mask ${parsed.subnetMask}` : '<network> mask <mask>'}`
      );
    });
    config.push(' exit');

    verification.push('show ip bgp summary', 'show ip bgp', 'show ip route bgp');
    rollback.push(`no router bgp ${localAs}`);
  }

  return { cli: { config, verification, rollback }, issues };
}

// --- Category 5: NAT / PAT Suite Generator ---
function generateNatSuite(state: NatSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'pat') {
    const aclVal = networkHelpers.validateAclIdentifier('standard', state.patAclNamed, state.patAclId);
    if (!aclVal.valid && aclVal.error) issues.push(`NAT ACL: ${aclVal.error}`);
    if (!state.patOutsideIface.trim()) issues.push('Outside Interface is required.');
    if (state.patInsideIfaces.every((i) => !i.iface.trim())) {
      issues.push('At least one Inside Interface is required.');
    }

    const aclId = state.patAclId.trim() || (state.patAclNamed ? 'NAT_OVERLOAD_ACL' : '10');
    const outIf = state.patOutsideIface.trim() || 'GigabitEthernet0/0';

    if (state.patAclNamed) {
      config.push(`ip access-list standard ${aclId}`);
      state.patSubnets.forEach((s, idx) => {
        const p = networkHelpers.parseCIDR(s.cidr);
        if (!p.valid) issues.push(`Inside Subnet #${idx + 1}: ${p.error}`);
        config.push(` permit ${p.valid ? `${p.networkAddress} ${p.wildcardMask}` : '<network> <wildcard>'}`);
      });
      config.push(' exit');
    } else {
      state.patSubnets.forEach((s, idx) => {
        const p = networkHelpers.parseCIDR(s.cidr);
        if (!p.valid) issues.push(`Inside Subnet #${idx + 1}: ${p.error}`);
        config.push(`access-list ${aclId} permit ${p.valid ? `${p.networkAddress} ${p.wildcardMask}` : '<network> <wildcard>'}`);
      });
    }

    config.push('!');
    config.push(`ip nat inside source list ${aclId} interface ${outIf} overload`);
    config.push('!');

    state.patInsideIfaces.forEach((item) => {
      if (item.iface.trim()) {
        config.push(`interface ${item.iface.trim()}`, ' ip nat inside', ' exit');
      }
    });
    config.push(`interface ${outIf}`, ' ip nat outside', ' exit');

    verification.push(
      'show ip nat translations',
      'show ip nat statistics',
      `show access-lists ${aclId}`
    );

    rollback.push(`no ip nat inside source list ${aclId} interface ${outIf} overload`);
    rollback.push(state.patAclNamed ? `no ip access-list standard ${aclId}` : `no access-list ${aclId}`);
    state.patInsideIfaces.forEach((item) => {
      if (item.iface.trim()) {
        rollback.push(`interface ${item.iface.trim()}`, ' no ip nat inside', ' exit');
      }
    });
    rollback.push(`interface ${outIf}`, ' no ip nat outside', ' exit');
  } else {
    // Tab B: Static 1-to-1 NAT & Port Forwarding
    state.staticRules.forEach((r, idx) => {
      const label = `NAT Rule #${idx + 1}`;
      if (!networkHelpers.isValidIPv4(r.localIp)) issues.push(`${label}: Invalid Inside Local IP.`);
      if (!networkHelpers.isValidIPv4(r.globalIp)) issues.push(`${label}: Invalid Inside Global IP.`);
      const ext = r.extendable ? ' extendable' : '';

      if (r.mode === '1to1') {
        const cmd = `ip nat inside source static ${r.localIp.trim() || '<local-ip>'} ${r.globalIp.trim() || '<global-ip>'}${ext}`;
        config.push(cmd);
        rollback.push(`no ${cmd}`);
      } else {
        const lp = networkHelpers.validatePort(r.localPort);
        const gp = networkHelpers.validatePort(r.globalPort);
        if (!lp.valid) issues.push(`${label} Local Port: ${lp.error}`);
        if (!gp.valid) issues.push(`${label} Global Port: ${gp.error}`);
        const cmd = `ip nat inside source static ${r.protocol} ${r.localIp.trim() || '<local-ip>'} ${r.localPort.trim() || '<local-port>'} ${r.globalIp.trim() || '<global-ip>'} ${r.globalPort.trim() || '<global-port>'}${ext}`;
        config.push(cmd);
        rollback.push(`no ${cmd}`);
      }
    });

    if (state.staticTagInterfaces) {
      config.push('!');
      state.staticInsideIfaces.forEach((item) => {
        if (item.iface.trim()) {
          config.push(`interface ${item.iface.trim()}`, ' ip nat inside', ' exit');
          rollback.push(`interface ${item.iface.trim()}`, ' no ip nat inside', ' exit');
        }
      });
      if (state.staticOutsideIface.trim()) {
        config.push(`interface ${state.staticOutsideIface.trim()}`, ' ip nat outside', ' exit');
        rollback.push(`interface ${state.staticOutsideIface.trim()}`, ' no ip nat outside', ' exit');
      }
    }

    verification.push(
      'show ip nat translations',
      'show ip nat statistics',
      'show running-config | include ip nat'
    );
  }

  return { cli: { config, verification, rollback }, issues };
}

// --- Category 6: Device Security & SSH Hardening Generator ---
function generateSecurity(state: SecurityState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const rollback: string[] = [];

  if (!state.hostname.trim() || /\s/.test(state.hostname.trim())) {
    issues.push('Hostname is required and cannot contain spaces.');
  }
  if (!state.domainName.trim() || /\s/.test(state.domainName.trim())) {
    issues.push('IP Domain Name is required for RSA key generation.');
  }
  if (!state.username.trim() || /\s/.test(state.username.trim())) {
    issues.push('Admin username is required (no spaces).');
  }
  if (!state.secret.trim()) {
    issues.push('Admin secret password is required.');
  }

  config.push(`hostname ${state.hostname.trim() || 'CORE-SW-01'}`);
  config.push(`ip domain name ${state.domainName.trim() || 'corp.example.com'}`);
  if (state.servicePasswordEncryption) {
    config.push('service password-encryption');
  }
  if (state.noIpHttpServer) {
    config.push('no ip http server');
  }
  if (state.noIpHttpSecureServer) {
    config.push('no ip http secure-server');
  }
  config.push('!');
  config.push(`username ${state.username.trim() || 'netadmin'} privilege ${state.privilege} secret ${state.secret.trim() || '<secret>'}`);
  if (state.useEnableSecret && state.enableSecret.trim()) {
    config.push(`enable secret ${state.enableSecret.trim()}`);
  }
  config.push('!');
  config.push(`crypto key generate rsa modulus ${state.rsaModulus}`);
  if (state.sshVersion2) {
    config.push('ip ssh version 2');
  }
  if (state.sshTimeoutEnabled && state.sshTimeout.trim()) {
    config.push(`ip ssh time-out ${state.sshTimeout.trim()}`);
  }
  if (state.sshRetriesEnabled && state.sshRetries.trim()) {
    config.push(`ip ssh authentication-retries ${state.sshRetries.trim()}`);
  }
  if (state.useBannerMotd && state.bannerMotd.trim()) {
    config.push('!');
    config.push(`banner motd ^C\n${state.bannerMotd.trim()}\n^C`);
  }
  config.push('!');
  config.push(`line vty ${state.vtyRange}`);
  if (state.vtyLoginLocal) config.push(' login local');
  if (state.vtyTransportSsh) config.push(' transport input ssh');
  if (state.vtyUseExecTimeout) {
    config.push(` exec-timeout ${state.vtyExecMin.trim() || '10'} ${state.vtyExecSec.trim() || '0'}`);
  }
  if (state.vtyAccessClass.trim()) {
    config.push(` access-class ${state.vtyAccessClass.trim()} in`);
  }
  config.push(' exit');

  const verification = [
    'show ip ssh',
    'show ssh',
    'show crypto key mypubkey rsa',
    'show running-config | section line vty',
  ];

  if (state.sshVersion2) rollback.push('no ip ssh version 2');
  rollback.push('crypto key zeroize rsa');
  rollback.push(`no username ${state.username.trim() || 'netadmin'}`);
  if (state.servicePasswordEncryption) rollback.push('no service password-encryption');
  if (state.noIpHttpServer) rollback.push('ip http server');
  rollback.push(`line vty ${state.vtyRange}`);
  rollback.push(' no transport input');
  if (state.vtyAccessClass.trim()) rollback.push(` no access-class ${state.vtyAccessClass.trim()} in`);
  rollback.push(' exit');
  rollback.push(`no ip domain name ${state.domainName.trim() || 'corp.example.com'}`);

  return { cli: { config, verification, rollback }, issues };
}

// --- Category 7: IPv6 Addressing & Static Routing Generator ---
function generateIpv6Suite(state: Ipv6SuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const rollback: string[] = [];

  if (state.unicastRouting) {
    config.push('ipv6 unicast-routing', '!');
  }

  if (state.activeTab === 'interface') {
    const iface = state.iface.trim() || 'GigabitEthernet0/0';
    if (!state.iface.trim()) issues.push('Interface name is required.');
    const parsed = networkHelpers.parseIPv6Prefix(state.globalPrefix);
    if (!parsed.valid) issues.push(`Global Unicast IPv6: ${parsed.error}`);
    if (state.useLinkLocal && !networkHelpers.isLinkLocalIPv6(state.linkLocalAddr)) {
      issues.push('Link-Local address must be a valid IPv6 address in the fe80::/10 range (e.g. fe80::1).');
    }

    config.push(`interface ${iface}`);
    if (state.description.trim()) config.push(` description ${state.description.trim()}`);
    if (parsed.valid) {
      config.push(` ipv6 address ${parsed.address}/${parsed.prefix}${state.eui64 ? ' eui-64' : ''}`);
    } else {
      config.push(` ipv6 address <ipv6-prefix>${state.eui64 ? ' eui-64' : ''}`);
    }
    if (state.useLinkLocal) {
      config.push(` ipv6 address ${state.linkLocalAddr.trim() || 'fe80::1'} link-local`);
    }
    config.push(state.noShutdown ? ' no shutdown' : ' shutdown');
    config.push(' exit');

    rollback.push(`interface ${iface}`);
    if (state.useLinkLocal) rollback.push(` no ipv6 address ${state.linkLocalAddr.trim() || 'fe80::1'} link-local`);
    if (parsed.valid) {
      rollback.push(` no ipv6 address ${parsed.address}/${parsed.prefix}${state.eui64 ? ' eui-64' : ''}`);
    } else {
      rollback.push(' no ipv6 address');
    }
    rollback.push(' exit');
  } else {
    state.routes.forEach((r, idx) => {
      const label = `IPv6 Route #${idx + 1}`;
      const p = networkHelpers.parseIPv6Prefix(r.prefix);
      if (!p.valid) issues.push(`${label} Prefix: ${p.error}`);

      const nh = r.nextHop.trim();
      const ex = r.exitIface.trim();
      if (!nh && !ex) issues.push(`${label}: Provide a Next-Hop IPv6 address and/or Exit Interface.`);
      if (nh && !networkHelpers.isValidIPv6(nh)) issues.push(`${label}: Invalid Next-Hop IPv6 address.`);
      if (nh && networkHelpers.isLinkLocalIPv6(nh) && !ex) {
        issues.push(`${label}: Exit Interface is REQUIRED when using a link-local (fe80::) Next-Hop.`);
      }
      if (r.ad.trim()) {
        const adNum = Number(r.ad.trim());
        if (!/^\d+$/.test(r.ad.trim()) || adNum < 1 || adNum > 254) {
          issues.push(`${label}: Administrative Distance must be 1–254.`);
        }
      }

      const prefStr = p.valid ? `${p.address}/${p.prefix}` : '<ipv6-prefix>';
      const targetStr = [ex, nh].filter(Boolean).join(' ') || '<next-hop>';
      const adStr = r.ad.trim() ? ` ${r.ad.trim()}` : '';
      config.push(`ipv6 route ${prefStr} ${targetStr}${adStr}`);
      rollback.push(`no ipv6 route ${prefStr} ${targetStr}`);
    });
  }

  if (state.unicastRouting) {
    rollback.push('! Optional (caution if other IPv6 services depend on it): no ipv6 unicast-routing');
  }

  const verification = ['show ipv6 interface brief', 'show ipv6 route'];
  return { cli: { config, verification, rollback }, issues };
}

// --- Category 8: Spanning Tree (Rapid PVST+) & Layer 2 Protection Generator ---
function generateStpSuite(state: StpSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'root') {
    const vRes = networkHelpers.validateVlanList(state.vlanRange);
    if (!vRes.valid && vRes.error) issues.push(`VLAN Range: ${vRes.error}`);
    if (state.rootRole === 'priority') {
      const pRes = networkHelpers.validateStpPriority(state.manualPriority);
      if (!pRes.valid && pRes.error) issues.push(`STP Priority: ${pRes.error}`);
    }

    const vlans = state.vlanRange.trim() || '1,10,20';
    const firstVlan = vlans.split(/[,\-]/)[0].trim() || '1';

    if (state.rapidPvst) {
      config.push('spanning-tree mode rapid-pvst');
      rollback.push('no spanning-tree mode');
    }
    if (state.rootRole === 'primary') {
      config.push(`spanning-tree vlan ${vlans} root primary`);
      rollback.push(`no spanning-tree vlan ${vlans} priority`);
    } else if (state.rootRole === 'secondary') {
      config.push(`spanning-tree vlan ${vlans} root secondary`);
      rollback.push(`no spanning-tree vlan ${vlans} priority`);
    } else {
      config.push(`spanning-tree vlan ${vlans} priority ${state.manualPriority.trim() || '24576'}`);
      rollback.push(`no spanning-tree vlan ${vlans} priority`);
    }
    if (state.portfastDefault) {
      config.push('spanning-tree portfast default');
      rollback.push('no spanning-tree portfast default');
    }
    if (state.bpduguardDefault) {
      config.push('spanning-tree portfast bpduguard default');
      rollback.push('no spanning-tree portfast bpduguard default');
    }

    verification.push('show spanning-tree summary', 'show spanning-tree root', `show spanning-tree vlan ${firstVlan}`);
  } else if (state.activeTab === 'snooping_dai') {
    const vRes = networkHelpers.validateVlanList(state.untrustedVlans);
    if (!vRes.valid && vRes.error) issues.push(`Untrusted VLANs: ${vRes.error}`);
    const vlans = state.untrustedVlans.trim() || '10,20';

    if (state.enableSnooping) {
      config.push('ip dhcp snooping');
      config.push(`ip dhcp snooping vlan ${vlans}`);
      if (state.noInfoOption) config.push('no ip dhcp snooping information option');
      rollback.push(`no ip dhcp snooping vlan ${vlans}`);
      if (state.noInfoOption) rollback.push('ip dhcp snooping information option');
      rollback.push('no ip dhcp snooping');
    }
    if (state.enableDai) {
      config.push(`ip arp inspection vlan ${vlans}`);
      rollback.push(`no ip arp inspection vlan ${vlans}`);
    }

    state.trustedIfaces.forEach((t, idx) => {
      if (!t.iface.trim()) {
        issues.push(`Trusted Uplink #${idx + 1}: Interface is required.`);
        return;
      }
      config.push('!', `interface ${t.iface.trim()}`);
      rollback.push(`interface ${t.iface.trim()}`);
      if (state.enableSnooping) {
        config.push(' ip dhcp snooping trust');
        rollback.push(' no ip dhcp snooping trust');
      }
      if (state.enableDai) {
        config.push(' ip arp inspection trust');
        rollback.push(' no ip arp inspection trust');
      }
      config.push(' exit');
      rollback.push(' exit');
    });

    verification.push(
      'show ip dhcp snooping',
      'show ip dhcp snooping binding',
      'show ip arp inspection',
      'show ip arp inspection interfaces'
    );
  } else {
    // Tab C: Discovery Protocols (CDP & LLDP)
    config.push(state.globalCdpRun ? 'cdp run' : 'no cdp run');
    config.push(state.globalLldpRun ? 'lldp run' : 'no lldp run');
    rollback.push(state.globalCdpRun ? 'no cdp run' : 'cdp run');
    rollback.push(state.globalLldpRun ? 'no lldp run' : 'lldp run');

    state.discoveryIfaces.forEach((d, idx) => {
      if (!d.iface.trim()) {
        issues.push(`Discovery Interface #${idx + 1}: Interface is required.`);
        return;
      }
      config.push('!', `interface ${d.iface.trim()}`);
      config.push(d.cdpEnable ? ' cdp enable' : ' no cdp enable');
      config.push(d.lldpTransmit ? ' lldp transmit' : ' no lldp transmit');
      config.push(d.lldpReceive ? ' lldp receive' : ' no lldp receive');
      config.push(' exit');

      rollback.push(`interface ${d.iface.trim()}`);
      rollback.push(' cdp enable', ' lldp transmit', ' lldp receive', ' exit');
    });

    verification.push('show cdp neighbors detail', 'show lldp neighbors detail');
  }

  return { cli: { config, verification, rollback }, issues };
}

// --- Category 9: HSRP & IOS DHCP Server Generator ---
function generateHsrpDhcpSuite(state: HsrpDhcpSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'hsrp') {
    const iface = state.hsrpIface.trim() || 'Vlan10';
    if (!state.hsrpIface.trim()) issues.push('Interface / SVI is required.');
    const grp = Number(state.hsrpGroup.trim());
    const maxGrp = state.hsrpVersion2 ? 4095 : 255;
    if (!/^\d+$/.test(state.hsrpGroup.trim()) || grp < 0 || grp > maxGrp) {
      issues.push(`HSRP Group must be 0–${maxGrp} for HSRPv${state.hsrpVersion2 ? '2' : '1'}.`);
    }
    if (!networkHelpers.isValidIPv4(state.hsrpVip)) {
      issues.push('Virtual IP must be a valid IPv4 address.');
    }
    const prio = Number(state.hsrpPriority.trim());
    if (!/^\d+$/.test(state.hsrpPriority.trim()) || prio < 0 || prio > 255) {
      issues.push('HSRP Priority must be 0–255.');
    }

    const g = state.hsrpGroup.trim() || '10';
    config.push(`interface ${iface}`);
    if (state.hsrpVersion2) config.push(' standby version 2');
    config.push(` standby ${g} ip ${state.hsrpVip.trim() || '<vip>'}`);
    config.push(` standby ${g} priority ${state.hsrpPriority.trim() || '100'}`);
    if (state.hsrpPreempt) config.push(` standby ${g} preempt`);
    if (state.hsrpTrackEnabled) {
      state.hsrpTracks.forEach((tr, idx) => {
        if (!tr.iface.trim()) issues.push(`Track #${idx + 1}: Uplink interface is required.`);
        const dec = Number(tr.decrement.trim());
        if (!/^\d+$/.test(tr.decrement.trim()) || dec < 1 || dec > 255) {
          issues.push(`Track #${idx + 1}: Decrement must be 1–255.`);
        }
        config.push(` standby ${g} track ${tr.iface.trim() || '<iface>'} decrement ${tr.decrement.trim() || '20'}`);
      });
    }
    config.push(' exit');

    rollback.push(`interface ${iface}`);
    if (state.hsrpTrackEnabled) {
      state.hsrpTracks.forEach((tr) => {
        if (tr.iface.trim()) rollback.push(` no standby ${g} track ${tr.iface.trim()}`);
      });
    }
    if (state.hsrpPreempt) rollback.push(` no standby ${g} preempt`);
    rollback.push(` no standby ${g} priority`);
    rollback.push(` no standby ${g} ip`);
    if (state.hsrpVersion2) rollback.push(' no standby version');
    rollback.push(' exit');

    verification.push('show standby brief', `show standby ${iface}`);
  } else {
    // Tab B: IOS DHCP Server
    state.dhcpExcluded.forEach((ex, idx) => {
      if (!networkHelpers.isValidIPv4(ex.startIp)) {
        issues.push(`Excluded Range #${idx + 1}: Invalid Start IPv4.`);
      }
      if (ex.endIp.trim() && !networkHelpers.isValidIPv4(ex.endIp)) {
        issues.push(`Excluded Range #${idx + 1}: Invalid End IPv4.`);
      }
      const line = ex.endIp.trim()
        ? `ip dhcp excluded-address ${ex.startIp.trim() || '<start>'} ${ex.endIp.trim()}`
        : `ip dhcp excluded-address ${ex.startIp.trim() || '<start>'}`;
      config.push(line);
      rollback.push(`no ${line}`);
    });

    if (!state.dhcpPoolName.trim() || /\s/.test(state.dhcpPoolName.trim())) {
      issues.push('DHCP Pool Name is required (no spaces).');
    }
    const parsedNet = networkHelpers.parseCIDR(state.dhcpNetworkCidr);
    if (!parsedNet.valid) issues.push(`DHCP Network: ${parsedNet.error}`);
    if (!networkHelpers.isValidIPv4(state.dhcpDefaultRouter)) {
      issues.push('Default Gateway must be a valid IPv4 address.');
    }
    if (state.dhcpDnsServer.trim() && !networkHelpers.isValidIPv4(state.dhcpDnsServer)) {
      issues.push('DNS Server must be a valid IPv4 address.');
    }

    const pool = state.dhcpPoolName.trim() || 'CORP_LAN_POOL';
    if (config.length > 0) config.push('!');
    config.push(`ip dhcp pool ${pool}`);
    config.push(` network ${parsedNet.valid ? `${parsedNet.networkAddress} ${parsedNet.subnetMask}` : '<network> <mask>'}`);
    config.push(` default-router ${state.dhcpDefaultRouter.trim() || '<gateway>'}`);
    if (state.dhcpDnsServer.trim()) config.push(` dns-server ${state.dhcpDnsServer.trim()}`);
    if (state.dhcpDomainName.trim()) config.push(` domain-name ${state.dhcpDomainName.trim()}`);
    if (state.dhcpLeaseInfinite) {
      config.push(' lease infinite');
    } else {
      config.push(` lease ${state.dhcpLeaseDays.trim() || '1'} ${state.dhcpLeaseHours.trim() || '0'} ${state.dhcpLeaseMins.trim() || '0'}`);
    }
    config.push(' exit');

    rollback.push(`no ip dhcp pool ${pool}`);
    verification.push('show ip dhcp binding', 'show ip dhcp pool', 'show ip dhcp conflict');
  }

  return { cli: { config, verification, rollback }, issues };
}

// --- Category 10: Management Services & AAA Generator ---
function generateMgmtAaaSuite(state: MgmtAaaSuiteState): { cli: GeneratedCLI; issues: string[] } {
  const issues: string[] = [];
  const config: string[] = [];
  const verification: string[] = [];
  const rollback: string[] = [];

  if (state.activeTab === 'ntp_syslog_snmp') {
    if (state.ntpPrimary.trim()) {
      if (!networkHelpers.isValidIPv4(state.ntpPrimary)) issues.push('Primary NTP Server must be a valid IPv4 address.');
      config.push(`ntp server ${state.ntpPrimary.trim()}${state.ntpPrimaryPrefer ? ' prefer' : ''}`);
      rollback.push(`no ntp server ${state.ntpPrimary.trim()}`);
    }
    if (state.ntpSecondary.trim()) {
      if (!networkHelpers.isValidIPv4(state.ntpSecondary)) issues.push('Secondary NTP Server must be a valid IPv4 address.');
      config.push(`ntp server ${state.ntpSecondary.trim()}`);
      rollback.push(`no ntp server ${state.ntpSecondary.trim()}`);
    }

    if (state.serviceTimestamps) {
      config.push('service timestamps log datetime msec');
      rollback.push('no service timestamps log');
    }
    if (state.syslogHost.trim()) {
      if (!networkHelpers.isValidIPv4(state.syslogHost)) issues.push('Syslog Host must be a valid IPv4 address.');
      config.push(`logging host ${state.syslogHost.trim()}`);
      config.push(`logging trap ${state.syslogTrap}`);
      rollback.push(`no logging host ${state.syslogHost.trim()}`);
      rollback.push('no logging trap');
    }

    if (state.snmpMode === 'v2c') {
      if (!state.snmpCommunity.trim() || /\s/.test(state.snmpCommunity.trim())) {
        issues.push('SNMPv2c community string is required (no spaces).');
      }
      const comm = state.snmpCommunity.trim() || 'NETOPS_RO';
      config.push('!', `snmp-server community ${comm} ${state.snmpAccess}`);
      rollback.push(`no snmp-server community ${comm}`);
    } else if (state.snmpMode === 'v3') {
      if (!state.snmpV3Group.trim()) issues.push('SNMPv3 Group Name is required.');
      if (!state.snmpV3User.trim()) issues.push('SNMPv3 Username is required.');
      if (state.snmpV3SecLevel !== 'noauth' && state.snmpV3AuthPass.trim().length < 8) {
        issues.push('SNMPv3 Auth Password must be at least 8 characters.');
      }
      if (state.snmpV3SecLevel === 'priv' && state.snmpV3PrivPass.trim().length < 8) {
        issues.push('SNMPv3 Priv Password must be at least 8 characters.');
      }
      const grp = state.snmpV3Group.trim() || 'SNMPV3_GRP';
      const usr = state.snmpV3User.trim() || 'snmpadmin';
      config.push('!', `snmp-server group ${grp} v3 ${state.snmpV3SecLevel}`);
      if (state.snmpV3SecLevel === 'priv') {
        config.push(
          `snmp-server user ${usr} ${grp} v3 auth ${state.snmpV3AuthProto} ${state.snmpV3AuthPass.trim() || '<auth-pass>'} priv ${state.snmpV3PrivProto} ${state.snmpV3PrivPass.trim() || '<priv-pass>'}`
        );
      } else if (state.snmpV3SecLevel === 'auth') {
        config.push(`snmp-server user ${usr} ${grp} v3 auth ${state.snmpV3AuthProto} ${state.snmpV3AuthPass.trim() || '<auth-pass>'}`);
      } else {
        config.push(`snmp-server user ${usr} ${grp} v3`);
      }
      rollback.push(`no snmp-server user ${usr} ${grp} v3`);
      rollback.push(`no snmp-server group ${grp} v3 ${state.snmpV3SecLevel}`);
    }

    verification.push('show ntp status', 'show ntp associations', 'show logging', 'show snmp');
    if (state.snmpMode === 'v3') verification.push('show snmp user');
  } else {
    // Tab B: AAA (TACACS+ & RADIUS)
    if (!state.aaaServerName.trim() || /\s/.test(state.aaaServerName.trim())) {
      issues.push('AAA Server Name is required (no spaces).');
    }
    if (!networkHelpers.isValidIPv4(state.aaaServerIp)) {
      issues.push('AAA Server IP must be a valid IPv4 address.');
    }
    if (!state.aaaServerKey.trim()) {
      issues.push('AAA Shared Secret Key is required.');
    }

    const protoWord = state.aaaProtocol === 'tacacs' ? 'tacacs' : 'radius';
    const groupProto = state.aaaProtocol === 'tacacs' ? 'tacacs+' : 'radius';
    const srvName = state.aaaServerName.trim() || (state.aaaProtocol === 'tacacs' ? 'ISE_TACACS_01' : 'ISE_RADIUS_01');
    const grpName = state.aaaGroupName.trim() || (state.aaaProtocol === 'tacacs' ? 'TACACS_SERVERS' : 'RADIUS_SERVERS');
    const methodTarget = state.aaaUseCustomGroup ? grpName : groupProto;

    if (state.aaaNewModel) config.push('aaa new-model', '!');
    config.push(`${protoWord} server ${srvName}`);
    config.push(` address ipv4 ${state.aaaServerIp.trim() || '<server-ip>'}`);
    config.push(` key ${state.aaaServerKey.trim() || '<secret>'}`);
    config.push(' exit');

    if (state.aaaUseCustomGroup) {
      config.push('!', `aaa group server ${groupProto} ${grpName}`);
      config.push(` server name ${srvName}`);
      config.push(' exit');
    }

    config.push('!');
    if (state.aaaAuthLoginDefault) {
      config.push(`aaa authentication login default group ${methodTarget} local`);
      rollback.push('no aaa authentication login default');
    }
    if (state.aaaAuthzExecDefault) {
      config.push(`aaa authorization exec default group ${methodTarget} local`);
      rollback.push('no aaa authorization exec default');
    }
    if (state.aaaAcctExecDefault) {
      config.push(`aaa accounting exec default start-stop group ${methodTarget}`);
      rollback.push('no aaa accounting exec default');
    }

    if (state.aaaUseCustomGroup) rollback.push(`no aaa group server ${groupProto} ${grpName}`);
    rollback.push(`no ${protoWord} server ${srvName}`);
    if (state.aaaNewModel) rollback.push('! Optional (verify local console access first): no aaa new-model');

    verification.push(
      'show aaa servers',
      state.aaaProtocol === 'tacacs' ? 'show tacacs' : 'show radius statistics',
      'show running-config | section aaa'
    );
  }

  return { cli: { config, verification, rollback }, issues };
}

// ============================================================================
// 7. SYNTAX HIGHLIGHTER & CIDR TOOLKIT MODAL
// ============================================================================

function highlightIOSLine(line: string): React.ReactNode {
  const trimmed = line.trim();
  if (!trimmed) return <span>&nbsp;</span>;
  if (trimmed.startsWith('!')) return <span className="text-slate-500 italic">{line}</span>;
  if (trimmed.startsWith('no ')) return <span className="text-rose-400">{line}</span>;
  if (trimmed.startsWith('show ')) return <span className="text-emerald-400">{line}</span>;

  const tokens = line.split(/(\s+)/);
  return tokens.map((tok, i) => {
    if (!tok.trim()) return <span key={i}>{tok}</span>;
    if (/^(enable|configure|terminal|end|write|memory|exit)$/.test(tok)) {
      return <span key={i} className="text-amber-300 font-semibold">{tok}</span>;
    }
    if (/^(permit)$/.test(tok)) return <span key={i} className="text-emerald-400 font-semibold">{tok}</span>;
    if (/^(deny)$/.test(tok)) return <span key={i} className="text-rose-400 font-semibold">{tok}</span>;
    if (/^(ip|access-list|interface|range|vlan|switchport|channel-group|router|spanning-tree|line|crypto|hostname|username)$/.test(tok)) {
      return <span key={i} className="text-cyan-400 font-medium">{tok}</span>;
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(tok)) {
      return <span key={i} className="text-sky-300">{tok}</span>;
    }
    return <span key={i} className="text-slate-200">{tok}</span>;
  });
}

const CidrToolkitModal: React.FC<{ open: boolean; onClose: () => void; onCopy: (txt: string) => void }> = ({
  open,
  onClose,
  onCopy,
}) => {
  const [input, setInput] = useState('192.168.10.0/24');
  const parsed = useMemo(() => networkHelpers.parseCIDR(input), [input]);
  if (!open) return null;

  const ciscoTarget = parsed.valid
    ? parsed.prefix === 0 && parsed.networkAddress === '0.0.0.0'
      ? 'any'
      : parsed.prefix === 32
        ? `host ${parsed.ip}`
        : `${parsed.networkAddress} ${parsed.wildcardMask}`
    : '—';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">CIDR &amp; Cisco Wildcard Toolkit</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. 192.168.10.0/24"
            className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 outline-none"
          />
          {!parsed.valid ? (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {parsed.error}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Network</div>
                  <div className="text-slate-100 mt-0.5">{parsed.networkAddress}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Broadcast</div>
                  <div className="text-slate-100 mt-0.5">{parsed.broadcastAddress}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Subnet Mask</div>
                  <div className="text-cyan-300 mt-0.5">{parsed.subnetMask}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Wildcard Mask</div>
                  <div className="text-emerald-400 mt-0.5">{parsed.wildcardMask}</div>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/30 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase text-slate-400">
                    Cisco Target ({parsed.usableHosts.toLocaleString()} usable hosts)
                  </div>
                  <code className="text-sm font-mono text-emerald-300">{ciscoTarget}</code>
                </div>
                <button
                  type="button"
                  onClick={() => onCopy(ciscoTarget)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. LOCAL STORAGE HOOK
// ============================================================================

function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // ignore
    }
  }, [key, storedValue]);
  return [storedValue, setStoredValue];
}

// ============================================================================
// 9. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Navigation & Persistence
  const [activeNavId, setActiveNavId] = useState<string>('acl-dmz');
  const [favorites, setFavorites] = useLocalStorage<string[]>('ios-forge-v3-favs', ['acl-dmz', 'vlan-access', 'l3-svi']);
  const [recent, setRecent] = useLocalStorage<string[]>('ios-forge-v3-recent', ['acl-dmz', 'vlan-access']);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [expandedCats, setExpandedCats] = useState<Record<CategoryId, boolean>>({
    acls: true,
    vlans: true,
    interfaces: true,
    routing: true,
    nat: true,
    security: true,
    ipv6: true,
    stp: true,
    hsrp_dhcp: true,
    mgmt_aaa: true,
  });
  const [mobileTab, setMobileTab] = useState<'nav' | 'form' | 'cli'>('form');

  // Builder States
  const [aclState, setAclState] = useState<AclState>(() => getAclPreset('dmz'));
  const [vlanState, setVlanState] = useState<VlanSuiteState>({
    activeTab: 'create',
    createIds: '10,20,30-35',
    createName: 'CORP_DATA',
    createStateActive: true,
    accessIface: 'GigabitEthernet1/0/1',
    accessIsRange: false,
    accessDesc: 'Workstation_Access_Port',
    accessVlan: '10',
    accessVoiceVlan: '20',
    accessPortfast: true,
    accessBpduguard: true,
    accessPortSecEnabled: true,
    accessPortSecMax: '2',
    accessPortSecViolation: 'restrict',
    accessPortSecSticky: true,
    trunkIface: 'TenGigabitEthernet1/0/1',
    trunkIsRange: false,
    trunkDesc: 'Uplink_to_Core_Switch',
    trunkDot1q: true,
    trunkNonegotiate: true,
    trunkAllowedMode: 'set',
    trunkAllowedList: '10,20,30-35',
    trunkNativeVlan: '999',
    ecMembers: 'GigabitEthernet1/0/1-4',
    ecId: '1',
    ecMode: 'active',
    ecPortType: 'trunk',
    ecTrunkDot1q: true,
    ecTrunkAllowedMode: 'set',
    ecTrunkAllowedList: '10,20,30-35',
    ecTrunkNativeVlan: '999',
    ecAccessVlan: '10',
    ecAccessVoiceVlan: '',
    ecAccessPortfast: false,
  });
  const [l3State, setL3State] = useState<L3InterfaceState>({
    iface: 'GigabitEthernet0/0',
    noSwitchport: false,
    description: 'Uplink_to_Core_Router',
    noShutdown: true,
    primaryIp: '10.10.20.1',
    primaryPrefix: '/24',
    useSecondary: false,
    secondaryIp: '10.10.21.1',
    secondaryPrefix: '/24',
    helpers: [{ id: uid(), ip: '10.99.0.50' }],
  });

  // Category 4: Routing Suite State
  const [routingState, setRoutingState] = useState<RoutingSuiteState>({
    activeTab: 'static',
    staticRoutes: [
      {
        id: uid(),
        destination: '10.50.0.0/16',
        nextHop: '192.168.1.1',
        exitIface: '',
        ad: '',
        name: 'TO_BRANCH_DC',
      },
    ],
    ospfSubTab: 'global',
    ospfIncludeGlobal: true,
    ospfPid: '1',
    ospfRouterId: '1.1.1.1',
    ospfPassiveDefault: true,
    ospfPassiveExceptions: [{ id: uid(), iface: 'GigabitEthernet0/0' }],
    ospfPassiveSpecific: [{ id: uid(), iface: 'GigabitEthernet0/1' }],
    ospfDefaultOriginate: false,
    ospfDefaultOriginateAlways: false,
    ospfRefBandwidth: '10000',
    ospfLogAdjDetail: true,
    ospfNetworks: [
      { id: uid(), cidr: '10.10.0.0/24', area: '0' },
      { id: uid(), cidr: '10.10.20.0/24', area: '0' },
    ],
    ospfInterfaces: [
      {
        id: uid(),
        enabled: true,
        iface: 'GigabitEthernet0/0',
        bindProcess: true,
        useGlobalPid: true,
        customPid: '1',
        area: '0',
        networkType: 'point-to-point',
        priority: '',
        cost: '',
        helloInterval: '',
        deadInterval: '',
        md5Enabled: false,
        md5KeyId: '1',
        md5Secret: 'OspfMd5Secret!',
      },
    ],
    ospfv3Pid: '1',
    ospfv3RouterId: '1.1.1.1',
    ospfv3PassiveDefault: false,
    ospfv3PassiveExceptions: [{ id: uid(), iface: 'GigabitEthernet0/0' }],
    ospfv3RefBandwidth: '',
    ospfv3Interfaces: [
      { id: uid(), iface: 'GigabitEthernet0/0', area: '0', ipv6Enable: true, pointToPoint: true, cost: '', priority: '' },
      { id: uid(), iface: 'Loopback0', area: '0', ipv6Enable: false, pointToPoint: false, cost: '', priority: '' },
    ],
    eigrpMode: 'named',
    eigrpInstanceName: 'CORP_EIGRP',
    eigrpAsn: '100',
    eigrpRouterId: '1.1.1.1',
    eigrpNoAutoSummary: true,
    eigrpNetworks: [
      { id: uid(), cidr: '10.0.0.0/24' },
      { id: uid(), cidr: '172.16.10.0/24' },
    ],
    eigrpPassiveDefault: true,
    eigrpPassiveExceptions: [{ id: uid(), iface: 'GigabitEthernet0/0' }],
    eigrpPassiveSpecific: [{ id: uid(), iface: 'GigabitEthernet0/1' }],
    eigrpStubEnabled: false,
    eigrpStubConnected: true,
    eigrpStubSummary: true,
    eigrpStubStatic: false,
    eigrpStubRedistributed: false,
    eigrpStubReceiveOnly: false,
    bgpLocalAs: '65001',
    bgpRouterId: '1.1.1.1',
    bgpLogNeighborChanges: true,
    bgpNeighbors: [
      {
        id: uid(),
        ip: '203.0.113.2',
        remoteAs: '65100',
        description: 'ISP_PRIMARY_UPLINK',
        useUpdateSource: false,
        updateSourceIface: 'Loopback0',
        nextHopSelf: false,
        useEbgpMultihop: false,
        ebgpMultihopTtl: '2',
      },
    ],
    bgpNetworks: [{ id: uid(), cidr: '198.51.100.0/24' }],
  });

  // Category 5: NAT / PAT Suite State
  const [natState, setNatState] = useState<NatSuiteState>({
    activeTab: 'pat',
    patInsideIfaces: [{ id: uid(), iface: 'GigabitEthernet0/1' }],
    patOutsideIface: 'GigabitEthernet0/0',
    patAclNamed: true,
    patAclId: 'NAT_OVERLOAD_ACL',
    patSubnets: [{ id: uid(), cidr: '192.168.10.0/24' }],
    staticRules: [
      {
        id: uid(),
        mode: 'port-forward',
        protocol: 'tcp',
        localIp: '172.16.50.10',
        localPort: '443',
        globalIp: '203.0.113.10',
        globalPort: '443',
        extendable: false,
      },
    ],
    staticTagInterfaces: true,
    staticInsideIfaces: [{ id: uid(), iface: 'GigabitEthernet0/1' }],
    staticOutsideIface: 'GigabitEthernet0/0',
  });

  // Category 6: Security & SSH State
  const [secState, setSecState] = useState<SecurityState>({
    hostname: 'CORE-SW-01',
    domainName: 'corp.example.com',
    username: 'netadmin',
    privilege: '15',
    secret: 'Cisc0!Str0ngPass2026',
    useEnableSecret: false,
    enableSecret: '',
    rsaModulus: '2048',
    sshVersion2: true,
    sshTimeoutEnabled: true,
    sshTimeout: '60',
    sshRetriesEnabled: true,
    sshRetries: '3',
    servicePasswordEncryption: true,
    noIpHttpServer: true,
    noIpHttpSecureServer: true,
    useBannerMotd: false,
    bannerMotd: 'Authorized Access Only. All activity is monitored and logged.',
    vtyRange: '0 15',
    vtyLoginLocal: true,
    vtyTransportSsh: true,
    vtyUseExecTimeout: true,
    vtyExecMin: '10',
    vtyExecSec: '0',
    vtyAccessClass: 'VTY_MGMT_IN',
  });
  const [showSecret, setShowSecret] = useState(false);

  // Category 7: IPv6 Addressing & Static Routing State
  const [ipv6State, setIpv6State] = useState<Ipv6SuiteState>({
    activeTab: 'interface',
    unicastRouting: true,
    iface: 'GigabitEthernet0/0',
    description: 'IPv6_Uplink_Core',
    noShutdown: true,
    globalPrefix: '2001:db8:acad:1::1/64',
    eui64: false,
    useLinkLocal: true,
    linkLocalAddr: 'fe80::1',
    routes: [
      { id: uid(), prefix: '::/0', nextHop: 'fe80::2', exitIface: 'GigabitEthernet0/0', ad: '' },
    ],
  });

  // Category 8: Spanning Tree & Layer 2 Protection State
  const [stpState, setStpState] = useState<StpSuiteState>({
    activeTab: 'root',
    rapidPvst: true,
    vlanRange: '1,10,20-30',
    rootRole: 'primary',
    manualPriority: '24576',
    portfastDefault: true,
    bpduguardDefault: true,
    enableSnooping: true,
    enableDai: true,
    untrustedVlans: '10,20',
    noInfoOption: true,
    trustedIfaces: [{ id: uid(), iface: 'TenGigabitEthernet1/0/1' }],
    globalCdpRun: true,
    globalLldpRun: true,
    discoveryIfaces: [
      { id: uid(), iface: 'GigabitEthernet1/0/1', cdpEnable: false, lldpTransmit: false, lldpReceive: false },
    ],
  });

  // Category 9: HSRP & IOS DHCP Server State
  const [hsrpDhcpState, setHsrpDhcpState] = useState<HsrpDhcpSuiteState>({
    activeTab: 'hsrp',
    hsrpIface: 'Vlan10',
    hsrpVersion2: true,
    hsrpGroup: '10',
    hsrpVip: '10.10.10.1',
    hsrpPriority: '110',
    hsrpPreempt: true,
    hsrpTrackEnabled: true,
    hsrpTracks: [{ id: uid(), iface: 'GigabitEthernet0/0', decrement: '20' }],
    dhcpExcluded: [{ id: uid(), startIp: '192.168.10.1', endIp: '192.168.10.20' }],
    dhcpPoolName: 'CORP_LAN_POOL',
    dhcpNetworkCidr: '192.168.10.0/24',
    dhcpDefaultRouter: '192.168.10.1',
    dhcpDnsServer: '10.99.0.53',
    dhcpDomainName: 'corp.example.com',
    dhcpLeaseInfinite: false,
    dhcpLeaseDays: '1',
    dhcpLeaseHours: '0',
    dhcpLeaseMins: '0',
  });

  // Category 10: Management Services & AAA State
  const [mgmtAaaState, setMgmtAaaState] = useState<MgmtAaaSuiteState>({
    activeTab: 'ntp_syslog_snmp',
    ntpPrimary: '10.99.0.123',
    ntpPrimaryPrefer: true,
    ntpSecondary: '10.99.0.124',
    syslogHost: '10.99.0.51',
    syslogTrap: 'informational',
    serviceTimestamps: true,
    snmpMode: 'v3',
    snmpCommunity: 'NETOPS_RO',
    snmpAccess: 'RO',
    snmpV3Group: 'NETOPS_V3_GRP',
    snmpV3SecLevel: 'priv',
    snmpV3User: 'snmpadmin',
    snmpV3AuthProto: 'sha',
    snmpV3AuthPass: 'AuthPass!2026',
    snmpV3PrivProto: 'aes 128',
    snmpV3PrivPass: 'PrivPass!2026',
    aaaNewModel: true,
    aaaProtocol: 'tacacs',
    aaaServerName: 'ISE_TACACS_01',
    aaaServerIp: '10.99.0.49',
    aaaServerKey: 'TacacsSharedKey!2026',
    aaaGroupName: 'TACACS_SERVERS',
    aaaUseCustomGroup: false,
    aaaAuthLoginDefault: true,
    aaaAuthzExecDefault: true,
    aaaAcctExecDefault: true,
  });

  // Terminal Toggles & UI State
  const [wrapConfT, setWrapConfT] = useState(true);
  const [includeVerification, setIncludeVerification] = useState(true);
  const [includeRollback, setIncludeRollback] = useState(false);
  const [annotateSyntax, setAnnotateSyntax] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cidrModalOpen, setCidrModalOpen] = useState(false);

  // Global Command Palette (Cmd+K / Ctrl+K)
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteIdx, setPaletteIdx] = useState(0);
  const paletteInputRef = useRef<HTMLInputElement>(null);
  const paletteListRef = useRef<HTMLUListElement>(null);
  const centerFormRef = useRef<HTMLElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2400);
  }, []);

  const focusFirstFormControl = useCallback(() => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        const container = centerFormRef.current;
        if (!container) return;
        const el = container.querySelector<HTMLElement>(
          'input:not([type="checkbox"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus({ preventScroll: true });
          el.classList.add('ring-2', 'ring-cyan-400', 'ring-offset-2', 'ring-offset-slate-950');
          setTimeout(() => {
            el.classList.remove('ring-2', 'ring-cyan-400', 'ring-offset-2', 'ring-offset-slate-950');
          }, 1200);
        }
      }, 60);
    });
  }, []);

  const activeNav = useMemo(
    () => NAV_TEMPLATES.find((t) => t.id === activeNavId) || NAV_TEMPLATES[0],
    [activeNavId]
  );

  const selectNav = useCallback(
    (id: string) => {
      const target = NAV_TEMPLATES.find((t) => t.id === id);
      if (!target) return;
      setActiveNavId(id);
      setRecent((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 5));
      if (target.builder === 'vlan' && target.vlanTab) {
        setVlanState((prev) => ({ ...prev, activeTab: target.vlanTab! }));
      }
      if (target.builder === 'routing' && target.routingTab) {
        setRoutingState((prev) => ({ ...prev, activeTab: target.routingTab! }));
      }
      if (target.builder === 'nat' && target.natTab) {
        setNatState((prev) => ({ ...prev, activeTab: target.natTab! }));
      }
      if (target.builder === 'ipv6' && target.ipv6Tab) {
        setIpv6State((prev) => ({ ...prev, activeTab: target.ipv6Tab! }));
      }
      if (target.builder === 'stp' && target.stpTab) {
        setStpState((prev) => ({ ...prev, activeTab: target.stpTab! }));
      }
      if (target.builder === 'hsrp_dhcp' && target.hsrpDhcpTab) {
        setHsrpDhcpState((prev) => ({ ...prev, activeTab: target.hsrpDhcpTab! }));
      }
      if (target.builder === 'mgmt_aaa' && target.mgmtAaaTab) {
        setMgmtAaaState((prev) => ({ ...prev, activeTab: target.mgmtAaaTab! }));
      }
      if (target.builder === 'acl' && target.aclPreset) {
        setAclState(getAclPreset(target.aclPreset));
      }
      if (target.builder === 'l3' && target.l3Preset) {
        if (target.l3Preset === 'svi') {
          setL3State((prev) => ({
            ...prev,
            iface: 'Vlan10',
            description: 'Corp_LAN_Gateway_SVI',
            primaryIp: '10.10.10.1',
            primaryPrefix: '/24',
          }));
        } else {
          setL3State((prev) => ({
            ...prev,
            iface: 'GigabitEthernet0/0',
            description: 'Uplink_to_Core_Router',
            primaryIp: '10.10.20.1',
            primaryPrefix: '/30',
          }));
        }
      }
      setMobileTab('form');
    },
    [setRecent]
  );

  const toggleFavorite = useCallback(
    (id: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
    },
    [setFavorites]
  );

  // --- Generate Live CLI & Validation ---
  const { generatedCLI, validationIssues, l3PrimaryInfo } = useMemo(() => {
    if (activeNav.builder === 'acl') {
      const res = generateAcl(aclState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'vlan') {
      const res = generateVlanSuite(vlanState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'l3') {
      const res = generateL3Interface(l3State);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: res.primaryInfo };
    }
    if (activeNav.builder === 'routing') {
      const res = generateRoutingSuite(routingState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'nat') {
      const res = generateNatSuite(natState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'ipv6') {
      const res = generateIpv6Suite(ipv6State);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'stp') {
      const res = generateStpSuite(stpState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'hsrp_dhcp') {
      const res = generateHsrpDhcpSuite(hsrpDhcpState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    if (activeNav.builder === 'mgmt_aaa') {
      const res = generateMgmtAaaSuite(mgmtAaaState);
      return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
    }
    const res = generateSecurity(secState);
    return { generatedCLI: res.cli, validationIssues: res.issues, l3PrimaryInfo: null };
  }, [activeNav, aclState, vlanState, l3State, routingState, natState, secState, ipv6State, stpState, hsrpDhcpState, mgmtAaaState]);

  const generatedLines = useMemo(() => {
    const lines: string[] = [
      '! ========================================================',
      `! IOS Forge — ${activeNav.title}`,
      '! ========================================================',
    ];
    if (wrapConfT) lines.push('enable', 'configure terminal');
    lines.push(...generatedCLI.config);
    if (wrapConfT) lines.push('end', 'write memory');

    if (includeVerification && generatedCLI.verification.length > 0) {
      lines.push('', '! --- Verification Commands ---', ...generatedCLI.verification);
    }
    if (includeRollback && generatedCLI.rollback.length > 0) {
      lines.push('', '! --- Rollback Configuration ---');
      if (wrapConfT) lines.push('configure terminal');
      lines.push(...generatedCLI.rollback);
      if (wrapConfT) lines.push('end', 'write memory');
    }
    return lines;
  }, [generatedCLI, activeNav.title, wrapConfT, includeVerification, includeRollback]);

  const cliText = useMemo(() => generatedLines.join('\n'), [generatedLines]);

  const handleCopyCLI = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(cliText);
      setCopied(true);
      showToast('Copied Cisco IOS CLI to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Clipboard access denied');
    }
  }, [cliText, showToast]);

  const handleDownloadCfg = () => {
    const blob = new Blob([cliText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNav.id}.cfg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${activeNav.id}.cfg`);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        setPaletteQuery('');
        setPaletteIdx(0);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyCLI();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyCLI]);

  useEffect(() => {
    if (paletteOpen) {
      setTimeout(() => paletteInputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  const paletteResults = useMemo(() => {
    const q = paletteQuery.trim();
    if (!q) return PALETTE_ITEMS;
    return PALETTE_ITEMS.map((item) => {
      const score = Math.max(
        fuzzyScore(q, item.title) * 1.2,
        fuzzyScore(q, item.category),
        fuzzyScore(q, item.snippet),
        ...item.keywords.map((kw) => fuzzyScore(q, kw) * 1.1)
      );
      return { item, score };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);
  }, [paletteQuery]);

  useEffect(() => {
    if (!paletteOpen || !paletteListRef.current) return;
    const activeEl = paletteListRef.current.children[paletteIdx] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [paletteIdx, paletteOpen]);

  const executePaletteItem = useCallback(
    (item: PaletteItem) => {
      setPaletteOpen(false);
      if (item.templateId) {
        selectNav(item.templateId);
        if (item.ospfSubTab) {
          setRoutingState((p) => ({ ...p, ospfSubTab: item.ospfSubTab! }));
        }
        if (item.eigrpMode) {
          setRoutingState((p) => ({ ...p, eigrpMode: item.eigrpMode! }));
        }
        focusFirstFormControl();
        return;
      }
      if (item.actionId === 'cidr') setCidrModalOpen(true);
      if (item.actionId === 'annotate') {
        setAnnotateSyntax((v) => {
          showToast(!v ? 'Annotate Syntax enabled' : 'Annotate Syntax hidden');
          return !v;
        });
      }
      if (item.actionId === 'wrap') setWrapConfT((v) => !v);
      if (item.actionId === 'verify') setIncludeVerification((v) => !v);
      if (item.actionId === 'rollback') setIncludeRollback((v) => !v);
      if (item.actionId === 'copy') handleCopyCLI();
    },
    [selectNav, focusFirstFormControl, handleCopyCLI, showToast]
  );

  const filteredCategories = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return CATEGORIES.map((cat) => ({
      ...cat,
      items: NAV_TEMPLATES.filter(
        (t) =>
          t.categoryId === cat.id &&
          (!q ||
            t.shortTitle.toLowerCase().includes(q) ||
            t.title.toLowerCase().includes(q) ||
            cat.label.toLowerCase().includes(q))
      ),
    })).filter((c) => c.items.length > 0);
  }, [sidebarSearch]);

  // --- ACL Rule Helpers ---
  const addAclRule = () => {
    setAclState((prev) => {
      const nextSeq = String((prev.rules.length + 1) * 10);
      return {
        ...prev,
        rules: [
          ...prev.rules,
          {
            id: uid(),
            seq: nextSeq,
            remark: '',
            action: 'permit',
            protocol: 'tcp',
            src: { mode: 'any', ip: '', cidrOrWildcard: '' },
            dst: { mode: 'any', ip: '', cidrOrWildcard: '' },
            dstPort: { operator: '', port1: '', port2: '' },
            showSrcPort: false,
            srcPort: { operator: '', port1: '', port2: '' },
            established: false,
            log: false,
          },
        ],
      };
    });
  };

  const resequenceAcl = () => {
    setAclState((prev) => ({
      ...prev,
      rules: prev.rules.map((r, i) => ({ ...r, seq: String((i + 1) * 10) })),
    }));
    showToast('Resequenced ACEs (10, 20, 30...)');
  };

  const moveAclRule = (idx: number, dir: -1 | 1) => {
    setAclState((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.rules.length) return prev;
      const copy = [...prev.rules];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return { ...prev, rules: copy };
    });
  };

  const duplicateAclRule = (idx: number) => {
    setAclState((prev) => {
      const copy = [...prev.rules];
      const orig = copy[idx];
      copy.splice(idx + 1, 0, {
        ...orig,
        id: uid(),
        src: { ...orig.src },
        dst: { ...orig.dst },
        dstPort: { ...orig.dstPort },
        srcPort: { ...orig.srcPort },
      });
      return { ...prev, rules: copy };
    });
  };

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === activeNav.categoryId);
  const isFavorited = favorites.includes(activeNav.id);
  const isSviDetected = /^vlan\d+$/i.test(l3State.iface.trim());
  const isLoopbackDetected = /^loopback\d+$/i.test(l3State.iface.trim());

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30">
      {/* ===================================================================== */}
      {/* TOP HEADER                                                            */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 lg:px-6 py-3">
        <div className="max-w-[1850px] mx-auto flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
              <Terminal className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">IOS Forge</h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                  <Cloud className="w-3 h-3" />
                  Workers Edge
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Cisco IOS Config Generator &amp; CLI Autocomplete
              </p>
            </div>
          </div>

          {/* Global Command Palette Trigger Button */}
          <button
            type="button"
            onClick={() => {
              setPaletteOpen(true);
              setPaletteQuery('');
              setPaletteIdx(0);
            }}
            className="flex-1 max-w-2xl flex items-center justify-between gap-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/50 rounded-lg px-3.5 py-2 text-left transition group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-xs sm:text-sm text-slate-400 group-hover:text-slate-200 truncate">
                Search tasks, commands, templates (e.g., portfast, block port, nat overload)...
              </span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[11px] text-slate-300 shrink-0">
              <Command className="w-3 h-3 text-cyan-400" />K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCidrModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-500/15 border border-slate-800 hover:border-cyan-500/40 text-xs font-medium text-cyan-300 flex items-center gap-1.5 transition"
            >
              <Calculator className="w-3.5 h-3.5" />
              CIDR Toolkit
            </button>
            <span className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-400">
              <Command className="w-3 h-3 text-cyan-400" />
              Ctrl+Shift+C
            </span>
          </div>
        </div>
      </header>

      {/* MOBILE PANE SWITCHER */}
      <div className="lg:hidden sticky top-[61px] z-30 bg-slate-900 border-b border-slate-800 px-3 py-2 flex gap-2">
        {[
          { id: 'nav', label: 'Templates', icon: FolderTree },
          { id: 'form', label: 'Builder', icon: Sliders },
          { id: 'cli', label: 'CLI Preview', icon: Code2 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setMobileTab(tab.id as 'nav' | 'form' | 'cli')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium ${
                mobileTab === tab.id
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* 3-PANE NOC WORKSPACE                                                  */}
      {/* ===================================================================== */}
      <main className="flex-1 max-w-[1850px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-slate-800">
        {/* PANE 1: LEFT SIDEBAR */}
        <aside className={`lg:col-span-3 xl:col-span-2 bg-slate-900/60 flex flex-col ${mobileTab === 'nav' ? 'block' : 'hidden lg:flex'}`}>
          <div className="p-3 border-b border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 outline-none"
              />
            </div>
          </div>

          <div className="p-3 space-y-5 overflow-y-auto flex-1">
            {favorites.length > 0 && !sidebarSearch && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 px-1">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  Favorites
                </div>
                <div className="space-y-1">
                  {favorites.map((id) => {
                    const item = NAV_TEMPLATES.find((t) => t.id === id);
                    if (!item) return null;
                    return (
                      <div
                        key={id}
                        onClick={() => selectNav(id)}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                          activeNavId === id
                            ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                            : 'text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="truncate">{item.shortTitle}</span>
                        <button onClick={(e) => toggleFavorite(id, e)} className="text-amber-400">
                          <Star className="w-3 h-3 fill-amber-400" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {recent.length > 0 && !sidebarSearch && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 px-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Recent
                </div>
                <div className="space-y-1">
                  {recent.map((id) => {
                    const item = NAV_TEMPLATES.find((t) => t.id === id);
                    if (!item) return null;
                    return (
                      <button
                        key={id}
                        onClick={() => selectNav(id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate ${
                          activeNavId === id ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {item.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {filteredCategories.map((cat) => {
                const Icon = cat.icon;
                const isOpen = expandedCats[cat.id] || Boolean(sidebarSearch);
                return (
                  <div key={cat.id} className="space-y-1">
                    <button
                      onClick={() => setExpandedCats((p) => ({ ...p, [cat.id]: !p[cat.id] }))}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800/50"
                    >
                      <span className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${cat.accent}`} />
                        {cat.label}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                        {cat.items.length}
                        {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pl-3 space-y-1 border-l border-slate-800 ml-3.5">
                        {cat.items.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => selectNav(item.id)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                              activeNavId === item.id
                                ? 'bg-cyan-500/15 text-cyan-200 font-medium border border-cyan-500/35'
                                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                            }`}
                          >
                            <span className="truncate">{item.shortTitle}</span>
                            {favorites.includes(item.id) && (
                              <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* PANE 2: CENTER PANEL (BUILDERS) */}
        <section
          ref={centerFormRef}
          className={`lg:col-span-5 xl:col-span-5 p-4 sm:p-6 bg-slate-950 overflow-y-auto ${mobileTab === 'form' ? 'block' : 'hidden lg:block'}`}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                {activeCategoryMeta && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">
                    {activeCategoryMeta.label}
                  </span>
                )}
                {validationIssues.length > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    <AlertCircle className="w-3 h-3" />
                    {validationIssues.length} {validationIssues.length === 1 ? 'issue' : 'issues'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                    <CheckCircle2 className="w-3 h-3" />
                    Valid IOS Syntax
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-white">{activeNav.title}</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">{activeNav.description}</p>
            </div>
            <button
              onClick={() => toggleFavorite(activeNav.id)}
              className={`p-2 rounded-lg border text-xs flex items-center gap-1.5 shrink-0 ${
                isFavorited
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorited ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
          </div>

          {/* =============================================================== */}
          {/* BUILDER 1: ACCESS CONTROL LISTS (ACLs)                          */}
          {/* =============================================================== */}
          {activeNav.builder === 'acl' && (() => {
            const idValidation = networkHelpers.validateAclIdentifier(
              aclState.kind,
              aclState.isNamed,
              aclState.identifier
            );
            return (
              <div className="mt-5 space-y-5">
                {/* ACL Metadata Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">ACL Type</label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                        {(['standard', 'extended'] as AclKind[]).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() =>
                              setAclState((p) => ({
                                ...p,
                                kind: k,
                                identifier: p.isNamed
                                  ? p.identifier
                                  : k === 'standard'
                                    ? '10'
                                    : '100',
                              }))
                            }
                            className={`py-1.5 rounded text-xs font-semibold capitalize transition ${
                              aclState.kind === k
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">ACL Format</label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                        {[
                          { val: true, label: 'Named' },
                          { val: false, label: 'Numbered' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              setAclState((p) => ({
                                ...p,
                                isNamed: opt.val,
                                identifier: opt.val
                                  ? p.kind === 'standard'
                                    ? 'VTY_MGMT_IN'
                                    : 'DMZ_WEB_IN'
                                  : p.kind === 'standard'
                                    ? '10'
                                    : '100',
                              }))
                            }
                            className={`py-1.5 rounded text-xs font-semibold transition ${
                              aclState.isNamed === opt.val
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">
                        {aclState.isNamed
                          ? 'ACL Name'
                          : aclState.kind === 'standard'
                            ? 'ACL Number (1–99, 1300–1999)'
                            : 'ACL Number (100–199, 2000–2699)'}
                      </label>
                      <input
                        type="text"
                        value={aclState.identifier}
                        onChange={(e) => setAclState((p) => ({ ...p, identifier: e.target.value }))}
                        className={`w-full bg-slate-950 border rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none ${
                          !idValidation.valid ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      {!idValidation.valid && (
                        <p className="text-[11px] text-rose-400">{idValidation.error}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={aclState.useSeqNumbers}
                          onChange={(e) => setAclState((p) => ({ ...p, useSeqNumbers: e.target.checked }))}
                          className="accent-cyan-500"
                        />
                        Sequence Numbers (10, 20...)
                      </label>
                      {aclState.useSeqNumbers && (
                        <button
                          type="button"
                          onClick={resequenceAcl}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-cyan-300 flex items-center gap-1"
                        >
                          <Hash className="w-3 h-3" />
                          Resequence
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Multi-Rule ACE Builder */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-400">
                      Access Control Entries ({aclState.rules.length})
                    </span>
                    <button
                      type="button"
                      onClick={addAclRule}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Rule (ACE)
                    </button>
                  </div>

                  {aclState.rules.map((rule, idx) => {
                    const updateRule = (patch: Partial<AclRule>) =>
                      setAclState((p) => ({
                        ...p,
                        rules: p.rules.map((r) => (r.id === rule.id ? { ...r, ...patch } : r)),
                      }));
                    const isL4 = aclState.kind === 'extended' && (rule.protocol === 'tcp' || rule.protocol === 'udp');

                    return (
                      <div key={rule.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        {/* Rule Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                          <div className="flex items-center gap-2">
                            {aclState.useSeqNumbers && (
                              <input
                                type="text"
                                value={rule.seq}
                                onChange={(e) => updateRule({ seq: e.target.value })}
                                placeholder="10"
                                className="w-14 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-amber-300 outline-none text-center"
                              />
                            )}
                            <span className="text-xs font-mono font-semibold text-slate-300">ACE #{idx + 1}</span>
                            <div className="inline-flex rounded-md bg-slate-950 border border-slate-700 p-0.5">
                              {(['permit', 'deny'] as AclAction[]).map((act) => (
                                <button
                                  key={act}
                                  type="button"
                                  onClick={() => updateRule({ action: act })}
                                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                                    rule.action === act
                                      ? act === 'permit'
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-rose-500/20 text-rose-300'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {act}
                                </button>
                              ))}
                            </div>
                            {aclState.kind === 'extended' && (
                              <select
                                value={rule.protocol}
                                onChange={(e) => updateRule({ protocol: e.target.value as AclProtocol })}
                                className="bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono text-cyan-300 outline-none"
                              >
                                {(['ip', 'tcp', 'udp', 'icmp', 'ospf', 'eigrp'] as AclProtocol[]).map((pr) => (
                                  <option key={pr} value={pr}>
                                    {pr}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveAclRule(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveAclRule(idx, 1)}
                              disabled={idx === aclState.rules.length - 1}
                              className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateAclRule(idx)}
                              className="p-1 text-slate-400 hover:text-cyan-300"
                              title="Duplicate rule"
                            >
                              <CopyPlus className="w-3.5 h-3.5" />
                            </button>
                            {aclState.rules.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAclState((p) => ({ ...p, rules: p.rules.filter((r) => r.id !== rule.id) }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-400"
                                title="Delete rule"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Optional Remark */}
                        <input
                          type="text"
                          value={rule.remark}
                          onChange={(e) => updateRule({ remark: e.target.value })}
                          placeholder="Optional remark (e.g. Allow HTTPS to DMZ Web Farm)"
                          className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 outline-none"
                        />

                        {/* Source & Destination */}
                        <div className="space-y-2.5">
                          <NetworkTargetInput
                            label="Src"
                            value={rule.src}
                            onChange={(next) => updateRule({ src: next })}
                          />
                          {aclState.kind === 'extended' && (
                            <NetworkTargetInput
                              label="Dst"
                              value={rule.dst}
                              onChange={(next) => updateRule({ dst: next })}
                            />
                          )}
                        </div>

                        {/* L4 Port Filtering */}
                        {isL4 && (
                          <div className="pt-2 border-t border-slate-800 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-semibold uppercase text-slate-400 w-16">Dst Port</span>
                              <select
                                value={rule.dstPort.operator}
                                onChange={(e) =>
                                  updateRule({
                                    dstPort: { ...rule.dstPort, operator: e.target.value as PortOperator },
                                  })
                                }
                                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                              >
                                <option value="">Any port</option>
                                <option value="eq">eq</option>
                                <option value="neq">neq</option>
                                <option value="gt">gt</option>
                                <option value="lt">lt</option>
                                <option value="range">range</option>
                              </select>
                              {rule.dstPort.operator && (
                                <>
                                  <PortProtocolAutocomplete
                                    value={rule.dstPort.port1}
                                    protocolFilter={rule.protocol as 'tcp' | 'udp'}
                                    onChange={(val) => updateRule({ dstPort: { ...rule.dstPort, port1: val } })}
                                    placeholder={rule.dstPort.operator === 'range' ? 'Start port' : 'Port / keyword'}
                                  />
                                  {rule.dstPort.operator === 'range' && (
                                    <PortProtocolAutocomplete
                                      value={rule.dstPort.port2}
                                      protocolFilter={rule.protocol as 'tcp' | 'udp'}
                                      onChange={(val) => updateRule({ dstPort: { ...rule.dstPort, port2: val } })}
                                      placeholder="End port"
                                    />
                                  )}
                                </>
                              )}
                            </div>

                            {rule.showSrcPort && (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase text-slate-400 w-16">Src Port</span>
                                <select
                                  value={rule.srcPort.operator}
                                  onChange={(e) =>
                                    updateRule({
                                      srcPort: { ...rule.srcPort, operator: e.target.value as PortOperator },
                                    })
                                  }
                                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                                >
                                  <option value="">Any port</option>
                                  <option value="eq">eq</option>
                                  <option value="neq">neq</option>
                                  <option value="gt">gt</option>
                                  <option value="lt">lt</option>
                                  <option value="range">range</option>
                                </select>
                                {rule.srcPort.operator && (
                                  <>
                                    <PortProtocolAutocomplete
                                      value={rule.srcPort.port1}
                                      protocolFilter={rule.protocol as 'tcp' | 'udp'}
                                      onChange={(val) => updateRule({ srcPort: { ...rule.srcPort, port1: val } })}
                                    />
                                    {rule.srcPort.operator === 'range' && (
                                      <PortProtocolAutocomplete
                                        value={rule.srcPort.port2}
                                        protocolFilter={rule.protocol as 'tcp' | 'udp'}
                                        onChange={(val) => updateRule({ srcPort: { ...rule.srcPort, port2: val } })}
                                      />
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Rule Flags */}
                        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800 text-xs text-slate-300">
                          {isL4 && (
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rule.showSrcPort}
                                onChange={(e) => updateRule({ showSrcPort: e.target.checked })}
                              />
                              Source Port Filter
                            </label>
                          )}
                          {aclState.kind === 'extended' && rule.protocol === 'tcp' && (
                            <label className="flex items-center gap-1.5 cursor-pointer font-mono text-cyan-300">
                              <input
                                type="checkbox"
                                checked={rule.established}
                                onChange={(e) => updateRule({ established: e.target.checked })}
                              />
                              established
                            </label>
                          )}
                          <label className="flex items-center gap-1.5 cursor-pointer font-mono">
                            <input
                              type="checkbox"
                              checked={rule.log}
                              onChange={(e) => updateRule({ log: e.target.checked })}
                            />
                            log
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Apply to Interface */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs font-semibold uppercase text-cyan-300 flex items-center gap-1.5">
                      <Cable className="w-3.5 h-3.5" />
                      Apply ACL to Interface (ip access-group)
                    </span>
                    <input
                      type="checkbox"
                      checked={aclState.applyToInterface}
                      onChange={(e) => setAclState((p) => ({ ...p, applyToInterface: e.target.checked }))}
                      className="accent-cyan-500"
                    />
                  </label>
                  {aclState.applyToInterface && (
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800">
                      <InterfaceAutocomplete
                        value={aclState.iface}
                        onChange={(v) => setAclState((p) => ({ ...p, iface: v }))}
                      />
                      <div className="inline-flex rounded-lg bg-slate-950 border border-slate-700 p-0.5">
                        {(['in', 'out'] as const).map((dir) => (
                          <button
                            key={dir}
                            type="button"
                            onClick={() => setAclState((p) => ({ ...p, direction: dir }))}
                            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold ${
                              aclState.direction === dir
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {dir}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* =============================================================== */}
          {/* BUILDER 2: VLANs & SWITCHPORTS (4-TAB SUITE)                    */}
          {/* =============================================================== */}
          {activeNav.builder === 'vlan' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'create', label: 'Create VLAN(s)' },
                    { id: 'access', label: 'Access Port' },
                    { id: 'trunk', label: 'Trunk Port' },
                    { id: 'etherchannel', label: 'EtherChannel' },
                  ] as { id: VlanTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setVlanState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(`vlan-${t.id}`);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      vlanState.activeTab === t.id
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB A: CREATE VLAN(s) */}
              {vlanState.activeTab === 'create' && (() => {
                const vCheck = networkHelpers.validateVlanList(vlanState.createIds);
                const isMulti = vlanState.createIds.includes(',') || vlanState.createIds.includes('-');
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">
                        VLAN ID or Range (e.g. 10,20,30-35)
                      </label>
                      <input
                        type="text"
                        value={vlanState.createIds}
                        onChange={(e) => setVlanState((p) => ({ ...p, createIds: e.target.value }))}
                        placeholder="10,20,30-35"
                        className={`w-full bg-slate-950 border rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none ${
                          !vCheck.valid ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      {vCheck.warning && (
                        <p className="text-[11px] text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {vCheck.warning}
                        </p>
                      )}
                      {vCheck.hint && (
                        <p className="text-[11px] text-cyan-300 flex items-center gap-1">
                          <Info className="w-3.5 h-3.5 shrink-0" /> {vCheck.hint}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">
                        VLAN Name {isMulti && '(Applies to single VLAN only)'}
                      </label>
                      <input
                        type="text"
                        disabled={isMulti}
                        value={vlanState.createName}
                        onChange={(e) => setVlanState((p) => ({ ...p, createName: e.target.value }))}
                        placeholder="CORP_DATA"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none disabled:opacity-40"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vlanState.createStateActive}
                        onChange={(e) => setVlanState((p) => ({ ...p, createStateActive: e.target.checked }))}
                      />
                      Include <code className="font-mono text-emerald-300">state active</code> &amp; <code className="font-mono text-emerald-300">no shutdown</code>
                    </label>
                  </div>
                );
              })()}

              {/* TAB B: ACCESS PORT */}
              {vlanState.activeTab === 'access' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Interface</label>
                        <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={vlanState.accessIsRange}
                            onChange={(e) => setVlanState((p) => ({ ...p, accessIsRange: e.target.checked }))}
                          />
                          Range
                        </label>
                      </div>
                      <InterfaceAutocomplete
                        value={vlanState.accessIface}
                        onChange={(v) => setVlanState((p) => ({ ...p, accessIface: v }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Description</label>
                      <input
                        type="text"
                        value={vlanState.accessDesc}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessDesc: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Access VLAN ID</label>
                      <input
                        type="text"
                        value={vlanState.accessVlan}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessVlan: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Voice VLAN ID (Optional)</label>
                      <input
                        type="text"
                        value={vlanState.accessVoiceVlan}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessVoiceVlan: e.target.value }))}
                        placeholder="e.g. 20"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-800 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vlanState.accessPortfast}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessPortfast: e.target.checked }))}
                      />
                      spanning-tree portfast
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vlanState.accessBpduguard}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessBpduguard: e.target.checked }))}
                      />
                      spanning-tree bpduguard enable
                    </label>
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-semibold uppercase text-emerald-300">Port Security</span>
                      <input
                        type="checkbox"
                        checked={vlanState.accessPortSecEnabled}
                        onChange={(e) => setVlanState((p) => ({ ...p, accessPortSecEnabled: e.target.checked }))}
                        className="accent-emerald-500"
                      />
                    </label>
                    {vlanState.accessPortSecEnabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Max MACs (1–4097)</label>
                          <input
                            type="text"
                            value={vlanState.accessPortSecMax}
                            onChange={(e) => setVlanState((p) => ({ ...p, accessPortSecMax: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Violation Mode</label>
                          <select
                            value={vlanState.accessPortSecViolation}
                            onChange={(e) =>
                              setVlanState((p) => ({
                                ...p,
                                accessPortSecViolation: e.target.value as 'shutdown' | 'restrict' | 'protect',
                              }))
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                          >
                            <option value="shutdown">shutdown</option>
                            <option value="restrict">restrict</option>
                            <option value="protect">protect</option>
                          </select>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-4">
                          <input
                            type="checkbox"
                            checked={vlanState.accessPortSecSticky}
                            onChange={(e) => setVlanState((p) => ({ ...p, accessPortSecSticky: e.target.checked }))}
                          />
                          mac-address sticky
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB C: TRUNK PORT */}
              {vlanState.activeTab === 'trunk' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Trunk Interface</label>
                        <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={vlanState.trunkIsRange}
                            onChange={(e) => setVlanState((p) => ({ ...p, trunkIsRange: e.target.checked }))}
                          />
                          Range
                        </label>
                      </div>
                      <InterfaceAutocomplete
                        value={vlanState.trunkIface}
                        onChange={(v) => setVlanState((p) => ({ ...p, trunkIface: v }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Description</label>
                      <input
                        type="text"
                        value={vlanState.trunkDesc}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkDesc: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vlanState.trunkDot1q}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkDot1q: e.target.checked }))}
                      />
                      switchport trunk encapsulation dot1q
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vlanState.trunkNonegotiate}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkNonegotiate: e.target.checked }))}
                      />
                      switchport nonegotiate
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Allowed VLANs Mode</label>
                      <select
                        value={vlanState.trunkAllowedMode}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkAllowedMode: e.target.value as AllowedVlanMode }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                      >
                        <option value="set">Exact list</option>
                        <option value="add">add</option>
                        <option value="remove">remove</option>
                        <option value="except">except</option>
                        <option value="all">all</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">VLAN List</label>
                      <input
                        type="text"
                        disabled={vlanState.trunkAllowedMode === 'all'}
                        value={vlanState.trunkAllowedList}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkAllowedList: e.target.value }))}
                        placeholder="10,20,30-35"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none disabled:opacity-40"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Native VLAN ID</label>
                      <input
                        type="text"
                        value={vlanState.trunkNativeVlan}
                        onChange={(e) => setVlanState((p) => ({ ...p, trunkNativeVlan: e.target.value }))}
                        placeholder="999"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB D: ETHERCHANNEL */}
              {vlanState.activeTab === 'etherchannel' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Member Interface Range</label>
                      <InterfaceAutocomplete
                        value={vlanState.ecMembers}
                        onChange={(v) => setVlanState((p) => ({ ...p, ecMembers: v }))}
                        placeholder="GigabitEthernet1/0/1-4"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Port-channel ID (1–64)</label>
                      <input
                        type="text"
                        value={vlanState.ecId}
                        onChange={(e) => setVlanState((p) => ({ ...p, ecId: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Negotiation Mode</label>
                      <select
                        value={vlanState.ecMode}
                        onChange={(e) => setVlanState((p) => ({ ...p, ecMode: e.target.value as ChannelMode }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                      >
                        <option value="active">active (LACP 802.3ad)</option>
                        <option value="passive">passive (LACP 802.3ad)</option>
                        <option value="desirable">desirable (PAgP)</option>
                        <option value="auto">auto (PAgP)</option>
                        <option value="on">on (Static — no protocol)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Port-channel Type</label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                        {(['trunk', 'access'] as const).map((pt) => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => setVlanState((p) => ({ ...p, ecPortType: pt }))}
                            className={`py-1.5 rounded text-xs font-semibold capitalize ${
                              vlanState.ecPortType === pt ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {pt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {vlanState.ecPortType === 'trunk' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Allowed Mode</label>
                        <select
                          value={vlanState.ecTrunkAllowedMode}
                          onChange={(e) =>
                            setVlanState((p) => ({ ...p, ecTrunkAllowedMode: e.target.value as AllowedVlanMode }))
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs font-mono text-cyan-300 outline-none"
                        >
                          <option value="set">Exact list</option>
                          <option value="add">add</option>
                          <option value="remove">remove</option>
                          <option value="all">all</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Allowed VLANs</label>
                        <input
                          type="text"
                          disabled={vlanState.ecTrunkAllowedMode === 'all'}
                          value={vlanState.ecTrunkAllowedList}
                          onChange={(e) => setVlanState((p) => ({ ...p, ecTrunkAllowedList: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none disabled:opacity-40"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Native VLAN</label>
                        <input
                          type="text"
                          value={vlanState.ecTrunkNativeVlan}
                          onChange={(e) => setVlanState((p) => ({ ...p, ecTrunkNativeVlan: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Access VLAN ID</label>
                        <input
                          type="text"
                          value={vlanState.ecAccessVlan}
                          onChange={(e) => setVlanState((p) => ({ ...p, ecAccessVlan: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Voice VLAN (Optional)</label>
                        <input
                          type="text"
                          value={vlanState.ecAccessVoiceVlan}
                          onChange={(e) => setVlanState((p) => ({ ...p, ecAccessVoiceVlan: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 3: LAYER 3 INTERFACES & SVI                             */}
          {/* =============================================================== */}
          {activeNav.builder === 'l3' && (
            <div className="mt-5 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Interface / SVI</label>
                      {(isSviDetected || isLoopbackDetected) && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          {isSviDetected ? 'SVI Detected' : 'Loopback'}
                        </span>
                      )}
                    </div>
                    <InterfaceAutocomplete
                      value={l3State.iface}
                      onChange={(v) => setL3State((p) => ({ ...p, iface: v }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-400">Description</label>
                    <input
                      type="text"
                      value={l3State.description}
                      onChange={(e) => setL3State((p) => ({ ...p, description: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  {!isSviDetected && !isLoopbackDetected && (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={l3State.noSwitchport}
                        onChange={(e) => setL3State((p) => ({ ...p, noSwitchport: e.target.checked }))}
                      />
                      no switchport (L3 Switch Port)
                    </label>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={l3State.noShutdown}
                      onChange={(e) => setL3State((p) => ({ ...p, noShutdown: e.target.checked }))}
                    />
                    no shutdown
                  </label>
                </div>

                {/* Primary IPv4 */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <label className="text-[11px] font-semibold uppercase text-slate-400">Primary IPv4 &amp; CIDR</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={l3State.primaryIp}
                      onChange={(e) => setL3State((p) => ({ ...p, primaryIp: e.target.value }))}
                      placeholder="10.10.20.1"
                      className="flex-1 min-w-[140px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                    {!l3State.primaryIp.includes('/') && (
                      <input
                        type="text"
                        value={l3State.primaryPrefix}
                        onChange={(e) => setL3State((p) => ({ ...p, primaryPrefix: e.target.value }))}
                        placeholder="/24"
                        className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                      />
                    )}
                    {l3PrimaryInfo?.valid && (
                      <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                        Mask: {l3PrimaryInfo.subnetMask}
                      </span>
                    )}
                  </div>
                  {l3PrimaryInfo?.valid && l3PrimaryInfo.isNetworkOrBroadcast && (
                    <p className="text-[11px] text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Address is the subnet network or broadcast address.
                    </p>
                  )}
                </div>

                {/* Secondary IPv4 */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={l3State.useSecondary}
                      onChange={(e) => setL3State((p) => ({ ...p, useSecondary: e.target.checked }))}
                    />
                    Configure Secondary IPv4 Address
                  </label>
                  {l3State.useSecondary && (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={l3State.secondaryIp}
                        onChange={(e) => setL3State((p) => ({ ...p, secondaryIp: e.target.value }))}
                        placeholder="10.10.21.1"
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                      />
                      {!l3State.secondaryIp.includes('/') && (
                        <input
                          type="text"
                          value={l3State.secondaryPrefix}
                          onChange={(e) => setL3State((p) => ({ ...p, secondaryPrefix: e.target.value }))}
                          placeholder="/24"
                          className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* IP Helper Addresses */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-300">
                      DHCP Relay (ip helper-address)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setL3State((p) => ({ ...p, helpers: [...p.helpers, { id: uid(), ip: '' }] }))
                      }
                      className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Helper
                    </button>
                  </div>
                  {l3State.helpers.map((h) => (
                    <div key={h.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={h.ip}
                        onChange={(e) =>
                          setL3State((p) => ({
                            ...p,
                            helpers: p.helpers.map((x) => (x.id === h.id ? { ...x, ip: e.target.value } : x)),
                          }))
                        }
                        placeholder="e.g. 10.99.0.50"
                        className={`flex-1 bg-slate-950 border rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none ${
                          h.ip && !networkHelpers.isValidIPv4(h.ip)
                            ? 'border-rose-500'
                            : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setL3State((p) => ({ ...p, helpers: p.helpers.filter((x) => x.id !== h.id) }))
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 4: ROUTING SUITE (5-TAB SUITE)                          */}
          {/* =============================================================== */}
          {activeNav.builder === 'routing' && (
            <div className="mt-5 space-y-5">
              {/* 5-Tab Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'static', label: 'Static' },
                    { id: 'ospf', label: 'OSPFv2' },
                    { id: 'ospfv3', label: 'OSPFv3' },
                    { id: 'eigrp', label: 'EIGRP' },
                    { id: 'bgp', label: 'BGP' },
                  ] as { id: RoutingTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setRoutingState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(`routing-${t.id}`);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      routingState.activeTab === t.id
                        ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: STATIC & DEFAULT ROUTES */}
              {routingState.activeTab === 'static' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold uppercase text-slate-400">
                      Static IPv4 Routes ({routingState.staticRoutes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRoutingState((p) => ({
                          ...p,
                          staticRoutes: [
                            ...p.staticRoutes,
                            { id: uid(), destination: '10.60.0.0/16', nextHop: '192.168.1.1', exitIface: '', ad: '', name: '' },
                          ],
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Route
                    </button>
                  </div>

                  {routingState.staticRoutes.map((route, idx) => {
                    const parsed = networkHelpers.parseCIDR(route.destination);
                    const hasHostBits = parsed.valid && parsed.ip !== parsed.networkAddress;
                    const updateRoute = (patch: Partial<StaticRouteEntry>) =>
                      setRoutingState((p) => ({
                        ...p,
                        staticRoutes: p.staticRoutes.map((r) => (r.id === route.id ? { ...r, ...patch } : r)),
                      }));
                    return (
                      <div key={route.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="text-xs font-mono font-semibold text-violet-300">Route #{idx + 1}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setRoutingState((p) => ({
                                  ...p,
                                  staticRoutes: [...p.staticRoutes, { ...route, id: uid() }],
                                }))
                              }
                              className="p-1 text-slate-400 hover:text-cyan-300"
                              title="Duplicate route"
                            >
                              <CopyPlus className="w-3.5 h-3.5" />
                            </button>
                            {routingState.staticRoutes.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRoutingState((p) => ({
                                    ...p,
                                    staticRoutes: p.staticRoutes.filter((r) => r.id !== route.id),
                                  }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">
                              Destination Network (CIDR)
                            </label>
                            <button
                              type="button"
                              onClick={() => updateRoute({ destination: '0.0.0.0/0', name: 'DEFAULT_GW' })}
                              className="px-2 py-0.5 rounded bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-[11px] font-mono text-violet-300"
                            >
                              Default Route (0.0.0.0/0)
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={route.destination}
                              onChange={(e) => updateRoute({ destination: e.target.value })}
                              placeholder="10.50.0.0/16 or 0.0.0.0/0"
                              className={`flex-1 bg-slate-950 border rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none ${
                                !parsed.valid ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                              }`}
                            />
                            {parsed.valid && (
                              <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300 border border-slate-700 shrink-0">
                                {parsed.networkAddress} {parsed.subnetMask}
                              </span>
                            )}
                          </div>
                          {hasHostBits && (
                            <p className="text-[11px] text-amber-400 flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> Host bits detected; auto-normalized to {parsed.networkAddress}/{parsed.prefix}.
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Next-Hop IP</label>
                            <input
                              type="text"
                              value={route.nextHop}
                              onChange={(e) => updateRoute({ nextHop: e.target.value })}
                              placeholder="e.g. 192.168.1.1"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Exit Interface (Optional)</label>
                            <InterfaceAutocomplete
                              value={route.exitIface}
                              onChange={(val) => updateRoute({ exitIface: val })}
                              placeholder="e.g. GigabitEthernet0/0 or Null0"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Admin Distance (1–255)</label>
                            <input
                              type="text"
                              value={route.ad}
                              onChange={(e) => updateRoute({ ad: e.target.value })}
                              placeholder="e.g. 200 (floating static)"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Route Name (Optional)</label>
                            <input
                              type="text"
                              value={route.name}
                              onChange={(e) => updateRoute({ name: e.target.value })}
                              placeholder="e.g. TO_BRANCH_DC"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: OSPFv2 (DUAL-MODE BUILDER) */}
              {routingState.activeTab === 'ospf' && (
                <div className="space-y-4">
                  {/* Dual-Mode Inner Switcher */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setRoutingState((p) => ({ ...p, ospfSubTab: 'global' }))}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                        routingState.ospfSubTab === 'global'
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Global Process
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                        {routingState.ospfIncludeGlobal ? `PID ${routingState.ospfPid}` : 'OFF'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoutingState((p) => ({ ...p, ospfSubTab: 'interface' }))}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                        routingState.ospfSubTab === 'interface'
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Interface Tuning
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                        {routingState.ospfInterfaces.filter((i) => i.enabled).length} active
                      </span>
                    </button>
                  </div>

                  {/* OSPFv2 SUB-TAB 1: GLOBAL PROCESS */}
                  {routingState.ospfSubTab === 'global' && (
                    <div className="space-y-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                        <label className="flex items-center justify-between cursor-pointer pb-2 border-b border-slate-800">
                          <span className="text-xs font-semibold uppercase text-cyan-300">Include Global OSPF Process</span>
                          <input
                            type="checkbox"
                            checked={routingState.ospfIncludeGlobal}
                            onChange={(e) => setRoutingState((p) => ({ ...p, ospfIncludeGlobal: e.target.checked }))}
                            className="accent-cyan-500"
                          />
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Process ID (1–65535)</label>
                            <input
                              type="text"
                              value={routingState.ospfPid}
                              onChange={(e) => setRoutingState((p) => ({ ...p, ospfPid: e.target.value }))}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Router ID (IPv4)</label>
                            <input
                              type="text"
                              value={routingState.ospfRouterId}
                              onChange={(e) => setRoutingState((p) => ({ ...p, ospfRouterId: e.target.value }))}
                              placeholder="e.g. 1.1.1.1"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Ref Bandwidth (Mbps)</label>
                            <input
                              type="text"
                              value={routingState.ospfRefBandwidth}
                              onChange={(e) => setRoutingState((p) => ({ ...p, ospfRefBandwidth: e.target.value }))}
                              placeholder="10000 (10G)"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-800">
                          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={routingState.ospfPassiveDefault}
                              onChange={(e) => setRoutingState((p) => ({ ...p, ospfPassiveDefault: e.target.checked }))}
                            />
                            passive-interface default
                          </label>
                          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={routingState.ospfDefaultOriginate}
                              onChange={(e) => setRoutingState((p) => ({ ...p, ospfDefaultOriginate: e.target.checked }))}
                            />
                            default-information originate
                          </label>
                          {routingState.ospfDefaultOriginate && (
                            <label className="flex items-center gap-2 text-xs text-cyan-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={routingState.ospfDefaultOriginateAlways}
                                onChange={(e) => setRoutingState((p) => ({ ...p, ospfDefaultOriginateAlways: e.target.checked }))}
                              />
                              always
                            </label>
                          )}
                        </div>

                        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="text-[11px] font-semibold uppercase text-cyan-300">
                              {routingState.ospfPassiveDefault
                                ? 'Active Interface Exceptions (no passive-interface)'
                                : 'Specific Passive Interfaces'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Tunnel0'].map((quickIf) => (
                                <button
                                  key={quickIf}
                                  type="button"
                                  onClick={() =>
                                    setRoutingState((p) =>
                                      p.ospfPassiveDefault
                                        ? {
                                            ...p,
                                            ospfPassiveExceptions: p.ospfPassiveExceptions.some((x) => x.iface === quickIf)
                                              ? p.ospfPassiveExceptions
                                              : [...p.ospfPassiveExceptions, { id: uid(), iface: quickIf }],
                                          }
                                        : {
                                            ...p,
                                            ospfPassiveSpecific: p.ospfPassiveSpecific.some((x) => x.iface === quickIf)
                                              ? p.ospfPassiveSpecific
                                              : [...p.ospfPassiveSpecific, { id: uid(), iface: quickIf }],
                                          }
                                    )
                                  }
                                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300"
                                >
                                  +{quickIf.replace('GigabitEthernet', 'Gi')}
                                </button>
                              ))}
                            </div>
                          </div>
                          {(routingState.ospfPassiveDefault
                            ? routingState.ospfPassiveExceptions
                            : routingState.ospfPassiveSpecific
                          ).map((item) => (
                            <div key={item.id} className="flex items-center gap-2">
                              <InterfaceAutocomplete
                                value={item.iface}
                                onChange={(val) =>
                                  setRoutingState((p) =>
                                    p.ospfPassiveDefault
                                      ? {
                                          ...p,
                                          ospfPassiveExceptions: p.ospfPassiveExceptions.map((x) =>
                                            x.id === item.id ? { ...x, iface: val } : x
                                          ),
                                        }
                                      : {
                                          ...p,
                                          ospfPassiveSpecific: p.ospfPassiveSpecific.map((x) =>
                                            x.id === item.id ? { ...x, iface: val } : x
                                          ),
                                        }
                                  )
                                }
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setRoutingState((p) =>
                                    p.ospfPassiveDefault
                                      ? { ...p, ospfPassiveExceptions: p.ospfPassiveExceptions.filter((x) => x.id !== item.id) }
                                      : { ...p, ospfPassiveSpecific: p.ospfPassiveSpecific.filter((x) => x.id !== item.id) }
                                  )
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Network Statements */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase text-slate-300">OSPF Network Statements</span>
                          <button
                            type="button"
                            onClick={() =>
                              setRoutingState((p) => ({
                                ...p,
                                ospfNetworks: [...p.ospfNetworks, { id: uid(), cidr: '10.10.30.0/24', area: '0' }],
                              }))
                            }
                            className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Network
                          </button>
                        </div>
                        {routingState.ospfNetworks.map((net) => {
                          const parsed = networkHelpers.parseCIDR(net.cidr);
                          const isBackbone = net.area.trim() === '0' || net.area.trim() === '0.0.0.0';
                          return (
                            <div key={net.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={net.cidr}
                                  onChange={(e) =>
                                    setRoutingState((p) => ({
                                      ...p,
                                      ospfNetworks: p.ospfNetworks.map((n) => (n.id === net.id ? { ...n, cidr: e.target.value } : n)),
                                    }))
                                  }
                                  placeholder="10.10.0.0/24"
                                  className="flex-1 min-w-[140px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-slate-400">Area</span>
                                  <input
                                    type="text"
                                    value={net.area}
                                    onChange={(e) =>
                                      setRoutingState((p) => ({
                                        ...p,
                                        ospfNetworks: p.ospfNetworks.map((n) => (n.id === net.id ? { ...n, area: e.target.value } : n)),
                                      }))
                                    }
                                    className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoutingState((p) => ({
                                      ...p,
                                      ospfNetworks: p.ospfNetworks.filter((n) => n.id !== net.id),
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                                {parsed.valid && (
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                                    {parsed.networkAddress} {parsed.wildcardMask}
                                  </span>
                                )}
                                {isBackbone && (
                                  <span className="px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                                    Backbone
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* OSPFv2 SUB-TAB 2: INTERFACE TUNING */}
                  {routingState.ospfSubTab === 'interface' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Tuned OSPF Interfaces ({routingState.ospfInterfaces.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRoutingState((p) => ({
                              ...p,
                              ospfInterfaces: [
                                ...p.ospfInterfaces,
                                {
                                  id: uid(),
                                  enabled: true,
                                  iface: 'GigabitEthernet0/1',
                                  bindProcess: true,
                                  useGlobalPid: true,
                                  customPid: p.ospfPid,
                                  area: '0',
                                  networkType: 'point-to-point',
                                  priority: '',
                                  cost: '',
                                  helloInterval: '',
                                  deadInterval: '',
                                  md5Enabled: false,
                                  md5KeyId: '1',
                                  md5Secret: '',
                                },
                              ],
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Interface
                        </button>
                      </div>

                      {routingState.ospfInterfaces.map((item, idx) => {
                        const updateIf = (patch: Partial<OspfInterfaceEntry>) =>
                          setRoutingState((p) => ({
                            ...p,
                            ospfInterfaces: p.ospfInterfaces.map((x) => (x.id === item.id ? { ...x, ...patch } : x)),
                          }));
                        const helloNum = Number(item.helloInterval);
                        const deadNum = Number(item.deadInterval);
                        const timerWarn =
                          item.helloInterval.trim() && item.deadInterval.trim() && !isNaN(helloNum) && !isNaN(deadNum) && deadNum < helloNum;

                        return (
                          <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3.5">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                              <label className="flex items-center gap-2 text-xs font-mono font-semibold text-cyan-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.enabled}
                                  onChange={(e) => updateIf({ enabled: e.target.checked })}
                                  className="accent-cyan-500"
                                />
                                Interface #{idx + 1}
                              </label>
                              {routingState.ospfInterfaces.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoutingState((p) => ({
                                      ...p,
                                      ospfInterfaces: p.ospfInterfaces.filter((x) => x.id !== item.id),
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold uppercase text-slate-400">Interface</label>
                                <InterfaceAutocomplete value={item.iface} onChange={(v) => updateIf({ iface: v })} />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold uppercase text-slate-400">Network Type</label>
                                <select
                                  value={item.networkType}
                                  onChange={(e) => updateIf({ networkType: e.target.value as OspfNetType })}
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                                >
                                  <option value="">Default (omit)</option>
                                  <option value="point-to-point">point-to-point</option>
                                  <option value="broadcast">broadcast</option>
                                  <option value="non-broadcast">non-broadcast</option>
                                  <option value="point-to-multipoint">point-to-multipoint</option>
                                </select>
                              </div>
                            </div>

                            {item.networkType === 'point-to-point' && (
                              <p className="text-[11px] text-cyan-300/90 flex items-center gap-1">
                                <Info className="w-3.5 h-3.5 shrink-0" /> Use point-to-point on routed links to skip DR/BDR election and speed convergence.
                              </p>
                            )}

                            {/* Process Binding */}
                            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center gap-3">
                              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.bindProcess}
                                  onChange={(e) => updateIf({ bindProcess: e.target.checked })}
                                />
                                ip ospf &lt;pid&gt; area &lt;area&gt;
                              </label>
                              {item.bindProcess && (
                                <>
                                  <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={item.useGlobalPid}
                                      onChange={(e) => updateIf({ useGlobalPid: e.target.checked })}
                                    />
                                    Use Global PID ({routingState.ospfPid})
                                  </label>
                                  {!item.useGlobalPid && (
                                    <input
                                      type="text"
                                      value={item.customPid}
                                      onChange={(e) => updateIf({ customPid: e.target.value })}
                                      placeholder="PID"
                                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-100"
                                    />
                                  )}
                                  <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-slate-400">Area:</span>
                                    <input
                                      type="text"
                                      value={item.area}
                                      onChange={(e) => updateIf({ area: e.target.value })}
                                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-cyan-300"
                                    />
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Priority & Cost */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <label className="text-[11px] font-semibold uppercase text-slate-400">Priority (0–255)</label>
                                  <div className="flex gap-1">
                                    {['0', '1', '255'].map((pr) => (
                                      <button
                                        key={pr}
                                        type="button"
                                        onClick={() => updateIf({ priority: pr })}
                                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-cyan-300"
                                      >
                                        {pr}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <input
                                  type="text"
                                  value={item.priority}
                                  onChange={(e) => updateIf({ priority: e.target.value })}
                                  placeholder="0 = never DR/BDR, 255 = force DR"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                                <p className="text-[10px] text-slate-500">0 = never become DR/BDR, 255 = force DR</p>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold uppercase text-slate-400">Reference Cost (1–65535)</label>
                                <input
                                  type="text"
                                  value={item.cost}
                                  onChange={(e) => updateIf({ cost: e.target.value })}
                                  placeholder="Optional (e.g. 10)"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                              </div>
                            </div>

                            {/* Hello / Dead Timers */}
                            <div className="space-y-1.5 pt-2 border-t border-slate-800">
                              <div className="flex items-center justify-between flex-wrap gap-1">
                                <span className="text-[11px] font-semibold uppercase text-slate-400">Hello / Dead Timers (sec)</span>
                                <div className="flex gap-1">
                                  {[
                                    { label: 'Default 10/40', h: '10', d: '40' },
                                    { label: 'Fast 5/20', h: '5', d: '20' },
                                    { label: 'Aggressive 1/4', h: '1', d: '4' },
                                  ].map((p) => (
                                    <button
                                      key={p.label}
                                      type="button"
                                      onClick={() => updateIf({ helloInterval: p.h, deadInterval: p.d })}
                                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-300"
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={item.helloInterval}
                                  onChange={(e) => updateIf({ helloInterval: e.target.value })}
                                  placeholder="Hello (e.g. 10)"
                                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                                <input
                                  type="text"
                                  value={item.deadInterval}
                                  onChange={(e) => updateIf({ deadInterval: e.target.value })}
                                  placeholder="Dead (e.g. 40)"
                                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                              </div>
                              {timerWarn && (
                                <p className="text-[11px] text-amber-400 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" /> Dead interval should be greater than or equal to Hello interval.
                                </p>
                              )}
                            </div>

                            {/* MD5 Auth */}
                            <div className="pt-2 border-t border-slate-800 space-y-2">
                              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.md5Enabled}
                                  onChange={(e) => updateIf({ md5Enabled: e.target.checked })}
                                />
                                MD5 Authentication (<code className="font-mono text-cyan-300">message-digest</code>)
                              </label>
                              {item.md5Enabled && (
                                <div className="grid grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    value={item.md5KeyId}
                                    onChange={(e) => updateIf({ md5KeyId: e.target.value })}
                                    placeholder="Key ID (1-255)"
                                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                  />
                                  <input
                                    type="text"
                                    value={item.md5Secret}
                                    onChange={(e) => updateIf({ md5Secret: e.target.value })}
                                    placeholder="MD5 Secret Key"
                                    className="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: OSPFv3 (IPv6 ROUTING) */}
              {routingState.activeTab === 'ospfv3' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex items-center gap-2">
                    <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>
                      <code className="font-mono font-semibold text-cyan-300">ipv6 unicast-routing</code> is automatically prepended at the top of the configuration.
                    </span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Process ID</label>
                        <input
                          type="text"
                          value={routingState.ospfv3Pid}
                          onChange={(e) => setRoutingState((p) => ({ ...p, ospfv3Pid: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">32-bit Router ID</label>
                        <input
                          type="text"
                          value={routingState.ospfv3RouterId}
                          onChange={(e) => setRoutingState((p) => ({ ...p, ospfv3RouterId: e.target.value }))}
                          placeholder="1.1.1.1"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Ref Bandwidth (Mbps)</label>
                        <input
                          type="text"
                          value={routingState.ospfv3RefBandwidth}
                          onChange={(e) => setRoutingState((p) => ({ ...p, ospfv3RefBandwidth: e.target.value }))}
                          placeholder="Optional"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      OSPFv3 requires a 32-bit dotted-decimal Router ID (IPv4 format) even on pure IPv6 routers.
                    </p>
                  </div>

                  {/* Per-Interface Assignments */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-400">
                        Per-Interface OSPFv3 Assignments ({routingState.ospfv3Interfaces.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRoutingState((p) => ({
                            ...p,
                            ospfv3Interfaces: [
                              ...p.ospfv3Interfaces,
                              { id: uid(), iface: 'GigabitEthernet0/1', area: '0', ipv6Enable: true, pointToPoint: true, cost: '', priority: '' },
                            ],
                          }))
                        }
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Interface
                      </button>
                    </div>

                    {routingState.ospfv3Interfaces.map((item) => {
                      const updateV3 = (patch: Partial<Ospfv3InterfaceEntry>) =>
                        setRoutingState((p) => ({
                          ...p,
                          ospfv3Interfaces: p.ospfv3Interfaces.map((x) => (x.id === item.id ? { ...x, ...patch } : x)),
                        }));
                      return (
                        <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <InterfaceAutocomplete value={item.iface} onChange={(v) => updateV3({ iface: v })} />
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-slate-400">Area</span>
                              <input
                                type="text"
                                value={item.area}
                                onChange={(e) => updateV3({ area: e.target.value })}
                                className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                              />
                            </div>
                            {routingState.ospfv3Interfaces.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRoutingState((p) => ({
                                    ...p,
                                    ospfv3Interfaces: p.ospfv3Interfaces.filter((x) => x.id !== item.id),
                                  }))
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={item.ipv6Enable}
                                onChange={(e) => updateV3({ ipv6Enable: e.target.checked })}
                              />
                              ipv6 enable
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={item.pointToPoint}
                                onChange={(e) => updateV3({ pointToPoint: e.target.checked })}
                              />
                              ipv6 ospf network point-to-point
                            </label>
                            <input
                              type="text"
                              value={item.cost}
                              onChange={(e) => updateV3({ cost: e.target.value })}
                              placeholder="Cost"
                              className="w-20 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-100"
                            />
                            <input
                              type="text"
                              value={item.priority}
                              onChange={(e) => updateV3({ priority: e.target.value })}
                              placeholder="Priority"
                              className="w-20 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-slate-100"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: EIGRP (CLASSIC & NAMED MODE) */}
              {routingState.activeTab === 'eigrp' && (
                <div className="space-y-4">
                  {/* Classic vs Named Mode Toggle */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                    {(
                      [
                        { id: 'classic', label: 'Classic Mode (router eigrp <asn>)' },
                        { id: 'named', label: 'Named Mode (address-family)' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setRoutingState((p) => ({ ...p, eigrpMode: m.id }))}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                          routingState.eigrpMode === m.id
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Core EIGRP Fields */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {routingState.eigrpMode === 'named' && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold uppercase text-slate-400">Virtual Instance Name</label>
                          <input
                            type="text"
                            value={routingState.eigrpInstanceName}
                            onChange={(e) => setRoutingState((p) => ({ ...p, eigrpInstanceName: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 outline-none"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">AS Number (1–65535)</label>
                        <input
                          type="text"
                          value={routingState.eigrpAsn}
                          onChange={(e) => setRoutingState((p) => ({ ...p, eigrpAsn: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Router ID (IPv4)</label>
                        <input
                          type="text"
                          value={routingState.eigrpRouterId}
                          onChange={(e) => setRoutingState((p) => ({ ...p, eigrpRouterId: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>

                    {routingState.eigrpMode === 'classic' ? (
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={routingState.eigrpNoAutoSummary}
                          onChange={(e) => setRoutingState((p) => ({ ...p, eigrpNoAutoSummary: e.target.checked }))}
                        />
                        no auto-summary
                      </label>
                    ) : (
                      <p className="text-[11px] text-emerald-300/90 flex items-center gap-1 pt-1">
                        <Info className="w-3.5 h-3.5" /> Named Mode disables auto-summary automatically by default.
                      </p>
                    )}
                  </div>

                  {/* EIGRP Networks */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-300">Network Statements (CIDR → Wildcard)</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRoutingState((p) => ({
                            ...p,
                            eigrpNetworks: [...p.eigrpNetworks, { id: uid(), cidr: '10.20.0.0/24' }],
                          }))
                        }
                        className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Network
                      </button>
                    </div>
                    {routingState.eigrpNetworks.map((n) => {
                      const parsed = networkHelpers.parseCIDR(n.cidr);
                      return (
                        <div key={n.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={n.cidr}
                            onChange={(e) =>
                              setRoutingState((p) => ({
                                ...p,
                                eigrpNetworks: p.eigrpNetworks.map((x) => (x.id === n.id ? { ...x, cidr: e.target.value } : x)),
                              }))
                            }
                            placeholder="10.0.0.0/24"
                            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          {parsed.valid && (
                            <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300 shrink-0">
                              {parsed.networkAddress} {parsed.wildcardMask}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setRoutingState((p) => ({
                                ...p,
                                eigrpNetworks: p.eigrpNetworks.filter((x) => x.id !== n.id),
                              }))
                            }
                            className="p-1 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Passive Interfaces & Stub Router */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-semibold uppercase text-slate-300">
                        Passive Interface Default ({routingState.eigrpMode === 'named' ? 'af-interface default' : 'passive-interface default'})
                      </span>
                      <input
                        type="checkbox"
                        checked={routingState.eigrpPassiveDefault}
                        onChange={(e) => setRoutingState((p) => ({ ...p, eigrpPassiveDefault: e.target.checked }))}
                        className="accent-cyan-500"
                      />
                    </label>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-cyan-300">
                          {routingState.eigrpPassiveDefault ? 'Active Interface Exceptions (no passive-interface)' : 'Specific Passive Interfaces'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRoutingState((p) =>
                              p.eigrpPassiveDefault
                                ? { ...p, eigrpPassiveExceptions: [...p.eigrpPassiveExceptions, { id: uid(), iface: '' }] }
                                : { ...p, eigrpPassiveSpecific: [...p.eigrpPassiveSpecific, { id: uid(), iface: '' }] }
                            )
                          }
                          className="text-xs text-cyan-400 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {(routingState.eigrpPassiveDefault ? routingState.eigrpPassiveExceptions : routingState.eigrpPassiveSpecific).map((item) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <InterfaceAutocomplete
                            value={item.iface}
                            onChange={(val) =>
                              setRoutingState((p) =>
                                p.eigrpPassiveDefault
                                  ? { ...p, eigrpPassiveExceptions: p.eigrpPassiveExceptions.map((x) => (x.id === item.id ? { ...x, iface: val } : x)) }
                                  : { ...p, eigrpPassiveSpecific: p.eigrpPassiveSpecific.map((x) => (x.id === item.id ? { ...x, iface: val } : x)) }
                              )
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRoutingState((p) =>
                                p.eigrpPassiveDefault
                                  ? { ...p, eigrpPassiveExceptions: p.eigrpPassiveExceptions.filter((x) => x.id !== item.id) }
                                  : { ...p, eigrpPassiveSpecific: p.eigrpPassiveSpecific.filter((x) => x.id !== item.id) }
                              )
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Stub Router */}
                    <div className="pt-3 border-t border-slate-800 space-y-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={routingState.eigrpStubEnabled}
                          onChange={(e) => setRoutingState((p) => ({ ...p, eigrpStubEnabled: e.target.checked }))}
                        />
                        Configure as EIGRP Stub Router (<code className="font-mono text-emerald-300">eigrp stub</code>)
                      </label>
                      {routingState.eigrpStubEnabled && (
                        <div className="flex flex-wrap gap-3 pl-5 text-xs text-slate-300">
                          {[
                            { key: 'eigrpStubConnected', label: 'connected' },
                            { key: 'eigrpStubSummary', label: 'summary' },
                            { key: 'eigrpStubStatic', label: 'static' },
                            { key: 'eigrpStubRedistributed', label: 'redistributed' },
                          ].map((f) => (
                            <label key={f.key} className={`flex items-center gap-1.5 cursor-pointer ${routingState.eigrpStubReceiveOnly ? 'opacity-40' : ''}`}>
                              <input
                                type="checkbox"
                                disabled={routingState.eigrpStubReceiveOnly}
                                checked={routingState[f.key as keyof RoutingSuiteState] as boolean}
                                onChange={(e) => setRoutingState((p) => ({ ...p, [f.key]: e.target.checked }))}
                              />
                              {f.label}
                            </label>
                          ))}
                          <label className="flex items-center gap-1.5 cursor-pointer text-amber-300">
                            <input
                              type="checkbox"
                              checked={routingState.eigrpStubReceiveOnly}
                              onChange={(e) => setRoutingState((p) => ({ ...p, eigrpStubReceiveOnly: e.target.checked }))}
                            />
                            receive-only
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: BGP PEERING */}
              {routingState.activeTab === 'bgp' && (() => {
                const localAsInfo = networkHelpers.validateASN(routingState.bgpLocalAs);
                return (
                  <div className="space-y-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold uppercase text-slate-400">Local AS Number</label>
                            {localAsInfo.valid && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                                {localAsInfo.is4Byte ? '4-Byte' : '2-Byte'} · {localAsInfo.isPrivate ? 'Private' : 'Public'}
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={routingState.bgpLocalAs}
                            onChange={(e) => setRoutingState((p) => ({ ...p, bgpLocalAs: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold uppercase text-slate-400">BGP Router ID</label>
                          <input
                            type="text"
                            value={routingState.bgpRouterId}
                            onChange={(e) => setRoutingState((p) => ({ ...p, bgpRouterId: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={routingState.bgpLogNeighborChanges}
                          onChange={(e) => setRoutingState((p) => ({ ...p, bgpLogNeighborChanges: e.target.checked }))}
                        />
                        bgp log-neighbor-changes
                      </label>
                    </div>

                    {/* BGP Neighbors */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase text-slate-400">BGP Neighbors</span>
                        <button
                          type="button"
                          onClick={() =>
                            setRoutingState((p) => ({
                              ...p,
                              bgpNeighbors: [
                                ...p.bgpNeighbors,
                                {
                                  id: uid(),
                                  ip: '10.0.0.2',
                                  remoteAs: p.bgpLocalAs,
                                  description: 'IBGP_CORE_PEER',
                                  useUpdateSource: true,
                                  updateSourceIface: 'Loopback0',
                                  nextHopSelf: true,
                                  useEbgpMultihop: false,
                                  ebgpMultihopTtl: '2',
                                },
                              ],
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Neighbor
                        </button>
                      </div>

                      {routingState.bgpNeighbors.map((nb, idx) => {
                        const isIbgp = nb.remoteAs.trim() && nb.remoteAs.trim() === routingState.bgpLocalAs.trim();
                        const updateNb = (patch: Partial<BgpNeighborEntry>) =>
                          setRoutingState((p) => ({
                            ...p,
                            bgpNeighbors: p.bgpNeighbors.map((x) => (x.id === nb.id ? { ...x, ...patch } : x)),
                          }));
                        return (
                          <div key={nb.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-semibold text-slate-200">Peer #{idx + 1}</span>
                                <span
                                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                                    isIbgp
                                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  }`}
                                >
                                  {isIbgp ? 'iBGP' : 'eBGP'}
                                </span>
                              </div>
                              {routingState.bgpNeighbors.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoutingState((p) => ({
                                      ...p,
                                      bgpNeighbors: p.bgpNeighbors.filter((x) => x.id !== nb.id),
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div className="space-y-1">
                                <label className="text-[11px] text-slate-400">Neighbor IP</label>
                                <input
                                  type="text"
                                  value={nb.ip}
                                  onChange={(e) => updateNb({ ip: e.target.value })}
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] text-slate-400">Remote AS</label>
                                <input
                                  type="text"
                                  value={nb.remoteAs}
                                  onChange={(e) => updateNb({ remoteAs: e.target.value })}
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] text-slate-400">Description</label>
                                <input
                                  type="text"
                                  value={nb.description}
                                  onChange={(e) => updateNb({ description: e.target.value })}
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800">
                              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={nb.useUpdateSource}
                                  onChange={(e) => updateNb({ useUpdateSource: e.target.checked })}
                                />
                                update-source
                              </label>
                              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={nb.nextHopSelf}
                                  onChange={(e) => updateNb({ nextHopSelf: e.target.checked })}
                                />
                                next-hop-self
                              </label>
                              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={nb.useEbgpMultihop}
                                  onChange={(e) => updateNb({ useEbgpMultihop: e.target.checked })}
                                />
                                ebgp-multihop
                              </label>
                            </div>

                            {(nb.useUpdateSource || nb.useEbgpMultihop) && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {nb.useUpdateSource && (
                                  <InterfaceAutocomplete
                                    value={nb.updateSourceIface}
                                    onChange={(val) => updateNb({ updateSourceIface: val })}
                                    placeholder="Loopback0"
                                  />
                                )}
                                {nb.useEbgpMultihop && (
                                  <input
                                    type="text"
                                    value={nb.ebgpMultihopTtl}
                                    onChange={(e) => updateNb({ ebgpMultihopTtl: e.target.value })}
                                    placeholder="TTL (e.g. 2)"
                                    className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Advertised Networks */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase text-slate-300">Advertised Networks</span>
                        <button
                          type="button"
                          onClick={() =>
                            setRoutingState((p) => ({
                              ...p,
                              bgpNetworks: [...p.bgpNetworks, { id: uid(), cidr: '' }],
                            }))
                          }
                          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Network
                        </button>
                      </div>
                      {routingState.bgpNetworks.map((net) => {
                        const parsed = networkHelpers.parseCIDR(net.cidr);
                        return (
                          <div key={net.id} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={net.cidr}
                              onChange={(e) =>
                                setRoutingState((p) => ({
                                  ...p,
                                  bgpNetworks: p.bgpNetworks.map((n) => (n.id === net.id ? { ...n, cidr: e.target.value } : n)),
                                }))
                              }
                              placeholder="198.51.100.0/24"
                              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                            />
                            {parsed.valid && (
                              <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300 shrink-0">
                                mask {parsed.subnetMask}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setRoutingState((p) => ({
                                  ...p,
                                  bgpNetworks: p.bgpNetworks.filter((n) => n.id !== net.id),
                                }))
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 5: NAT / PAT SUITE (2-TAB SUITE)                        */}
          {/* =============================================================== */}
          {activeNav.builder === 'nat' && (
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'pat', label: 'PAT (NAT Overload)' },
                    { id: 'static', label: 'Static 1-to-1 & Port Forward' },
                  ] as { id: NatTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setNatState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(`nat-${t.id}`);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      natState.activeTab === t.id
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB A: PAT (NAT OVERLOAD) */}
              {natState.activeTab === 'pat' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">ACL Format</label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                        {[
                          { val: true, label: 'Named' },
                          { val: false, label: 'Numbered' },
                        ].map((o) => (
                          <button
                            key={o.label}
                            type="button"
                            onClick={() =>
                              setNatState((p) => ({
                                ...p,
                                patAclNamed: o.val,
                                patAclId: o.val ? 'NAT_OVERLOAD_ACL' : '10',
                              }))
                            }
                            className={`py-1 rounded text-xs font-medium ${
                              natState.patAclNamed === o.val ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">
                        {natState.patAclNamed ? 'Standard ACL Name' : 'Standard ACL Number (1–99)'}
                      </label>
                      <input
                        type="text"
                        value={natState.patAclId}
                        onChange={(e) => setNatState((p) => ({ ...p, patAclId: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  {/* Inside Subnets */}
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase text-slate-300">Internal Subnet(s) CIDR</label>
                      <button
                        type="button"
                        onClick={() =>
                          setNatState((p) => ({ ...p, patSubnets: [...p.patSubnets, { id: uid(), cidr: '10.10.0.0/16' }] }))
                        }
                        className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Subnet
                      </button>
                    </div>
                    {natState.patSubnets.map((s) => {
                      const parsed = networkHelpers.parseCIDR(s.cidr);
                      return (
                        <div key={s.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={s.cidr}
                            onChange={(e) =>
                              setNatState((p) => ({
                                ...p,
                                patSubnets: p.patSubnets.map((x) => (x.id === s.id ? { ...x, cidr: e.target.value } : x)),
                              }))
                            }
                            placeholder="192.168.10.0/24"
                            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          {parsed.valid && (
                            <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-emerald-300 shrink-0">
                              {parsed.networkAddress} {parsed.wildcardMask}
                            </span>
                          )}
                          {natState.patSubnets.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setNatState((p) => ({ ...p, patSubnets: p.patSubnets.filter((x) => x.id !== s.id) }))
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Inside & Outside Interfaces */}
                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold uppercase text-slate-300">Inside Interface(s)</label>
                        <button
                          type="button"
                          onClick={() =>
                            setNatState((p) => ({ ...p, patInsideIfaces: [...p.patInsideIfaces, { id: uid(), iface: '' }] }))
                          }
                          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Inside
                        </button>
                      </div>
                      {natState.patInsideIfaces.map((item) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <InterfaceAutocomplete
                            value={item.iface}
                            onChange={(val) =>
                              setNatState((p) => ({
                                ...p,
                                patInsideIfaces: p.patInsideIfaces.map((x) => (x.id === item.id ? { ...x, iface: val } : x)),
                              }))
                            }
                          />
                          {natState.patInsideIfaces.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setNatState((p) => ({
                                  ...p,
                                  patInsideIfaces: p.patInsideIfaces.filter((x) => x.id !== item.id),
                                }))
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase text-slate-300">Outside Interface (WAN)</label>
                      <InterfaceAutocomplete
                        value={natState.patOutsideIface}
                        onChange={(val) => setNatState((p) => ({ ...p, patOutsideIface: val }))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB B: STATIC 1-TO-1 NAT & PORT FORWARDING */}
              {natState.activeTab === 'static' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-400">
                      Static NAT Rules ({natState.staticRules.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNatState((p) => ({
                          ...p,
                          staticRules: [
                            ...p.staticRules,
                            {
                              id: uid(),
                              mode: '1to1',
                              protocol: 'tcp',
                              localIp: '172.16.50.20',
                              localPort: '80',
                              globalIp: '203.0.113.20',
                              globalPort: '80',
                              extendable: false,
                            },
                          ],
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Rule
                    </button>
                  </div>

                  {natState.staticRules.map((rule, idx) => {
                    const updateRule = (patch: Partial<StaticNatRule>) =>
                      setNatState((p) => ({
                        ...p,
                        staticRules: p.staticRules.map((r) => (r.id === rule.id ? { ...r, ...patch } : r)),
                      }));
                    return (
                      <div key={rule.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-semibold text-amber-300">Rule #{idx + 1}</span>
                            <div className="inline-flex rounded-md bg-slate-950 border border-slate-700 p-0.5">
                              {[
                                { id: '1to1', label: '1-to-1 Static' },
                                { id: 'port-forward', label: 'Port Forward' },
                              ].map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => updateRule({ mode: m.id as '1to1' | 'port-forward' })}
                                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                    rule.mode === m.id ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          {natState.staticRules.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setNatState((p) => ({ ...p, staticRules: p.staticRules.filter((r) => r.id !== rule.id) }))
                              }
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] text-slate-400">Inside Local IP</label>
                              {networkHelpers.isRFC1918(rule.localIp) && (
                                <span className="text-[10px] font-mono text-emerald-400">RFC1918</span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={rule.localIp}
                              onChange={(e) => updateRule({ localIp: e.target.value })}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Inside Global IP</label>
                            <input
                              type="text"
                              value={rule.globalIp}
                              onChange={(e) => updateRule({ globalIp: e.target.value })}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        </div>

                        {rule.mode === 'port-forward' && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                            <div className="space-y-1">
                              <label className="text-[11px] text-slate-400">Protocol</label>
                              <select
                                value={rule.protocol}
                                onChange={(e) => updateRule({ protocol: e.target.value as 'tcp' | 'udp' })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                              >
                                <option value="tcp">tcp</option>
                                <option value="udp">udp</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] text-slate-400">Local Port</label>
                              <PortProtocolAutocomplete
                                value={rule.localPort}
                                protocolFilter={rule.protocol}
                                onChange={(v) => updateRule({ localPort: v })}
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] text-slate-400">Global Port</label>
                              <PortProtocolAutocomplete
                                value={rule.globalPort}
                                protocolFilter={rule.protocol}
                                onChange={(v) => updateRule({ globalPort: v })}
                              />
                            </div>
                          </div>
                        )}

                        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rule.extendable}
                            onChange={(e) => updateRule({ extendable: e.target.checked })}
                          />
                          extendable
                        </label>
                      </div>
                    );
                  })}

                  {/* Interface Tagging */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-semibold uppercase text-slate-300">Tag Inside / Outside Interfaces</span>
                      <input
                        type="checkbox"
                        checked={natState.staticTagInterfaces}
                        onChange={(e) => setNatState((p) => ({ ...p, staticTagInterfaces: e.target.checked }))}
                        className="accent-cyan-500"
                      />
                    </label>
                    {natState.staticTagInterfaces && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Inside Interface</label>
                          <InterfaceAutocomplete
                            value={natState.staticInsideIfaces[0]?.iface || ''}
                            onChange={(val) =>
                              setNatState((p) => ({
                                ...p,
                                staticInsideIfaces: [{ id: p.staticInsideIfaces[0]?.id || uid(), iface: val }],
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Outside Interface</label>
                          <InterfaceAutocomplete
                            value={natState.staticOutsideIface}
                            onChange={(val) => setNatState((p) => ({ ...p, staticOutsideIface: val }))}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 6: DEVICE SECURITY & SSHv2 HARDENING                    */}
          {/* =============================================================== */}
          {activeNav.builder === 'security' && (
            <div className="mt-5 space-y-4">
              {/* Device Identity */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase text-rose-300">1. Device Identity</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Hostname</label>
                    <input
                      type="text"
                      value={secState.hostname}
                      onChange={(e) => setSecState((p) => ({ ...p, hostname: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">IP Domain Name</label>
                    <input
                      type="text"
                      value={secState.domainName}
                      onChange={(e) => setSecState((p) => ({ ...p, domainName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Local Admin Account */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase text-rose-300">2. Local Admin Account</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Username</label>
                    <input
                      type="text"
                      value={secState.username}
                      onChange={(e) => setSecState((p) => ({ ...p, username: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Privilege Level</label>
                    <select
                      value={secState.privilege}
                      onChange={(e) => setSecState((p) => ({ ...p, privilege: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                    >
                      {Array.from({ length: 15 }, (_, i) => 15 - i).map((lvl) => (
                        <option key={lvl} value={String(lvl)}>
                          Privilege {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Secret Password</label>
                    <div className="relative">
                      <input
                        type={showSecret ? 'text' : 'password'}
                        value={secState.secret}
                        onChange={(e) => setSecState((p) => ({ ...p, secret: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={secState.useEnableSecret}
                    onChange={(e) => setSecState((p) => ({ ...p, useEnableSecret: e.target.checked }))}
                  />
                  Configure <code className="font-mono text-cyan-300">enable secret</code>
                </label>
                {secState.useEnableSecret && (
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={secState.enableSecret}
                    onChange={(e) => setSecState((p) => ({ ...p, enableSecret: e.target.value }))}
                    placeholder="Enable secret password"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                  />
                )}
              </div>

              {/* SSHv2 & Management Plane */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase text-rose-300">3. SSHv2 &amp; Management Plane</div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-slate-400">RSA Key Modulus:</span>
                  {(['2048', '4096'] as const).map((bits) => (
                    <button
                      key={bits}
                      type="button"
                      onClick={() => setSecState((p) => ({ ...p, rsaModulus: bits }))}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold ${
                        secState.rsaModulus === bits
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {bits}-bit
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800 text-xs text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.sshVersion2}
                      onChange={(e) => setSecState((p) => ({ ...p, sshVersion2: e.target.checked }))}
                    />
                    ip ssh version 2
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.servicePasswordEncryption}
                      onChange={(e) => setSecState((p) => ({ ...p, servicePasswordEncryption: e.target.checked }))}
                    />
                    service password-encryption
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.noIpHttpServer}
                      onChange={(e) => setSecState((p) => ({ ...p, noIpHttpServer: e.target.checked }))}
                    />
                    no ip http server
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.noIpHttpSecureServer}
                      onChange={(e) => setSecState((p) => ({ ...p, noIpHttpSecureServer: e.target.checked }))}
                    />
                    no ip http secure-server
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.sshTimeoutEnabled}
                      onChange={(e) => setSecState((p) => ({ ...p, sshTimeoutEnabled: e.target.checked }))}
                    />
                    ip ssh time-out {secState.sshTimeout}s
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.sshRetriesEnabled}
                      onChange={(e) => setSecState((p) => ({ ...p, sshRetriesEnabled: e.target.checked }))}
                    />
                    ip ssh authentication-retries {secState.sshRetries}
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-2 border-t border-slate-800">
                  <input
                    type="checkbox"
                    checked={secState.useBannerMotd}
                    onChange={(e) => setSecState((p) => ({ ...p, useBannerMotd: e.target.checked }))}
                  />
                  Include <code className="font-mono text-cyan-300">banner motd</code>
                </label>
                {secState.useBannerMotd && (
                  <textarea
                    rows={2}
                    value={secState.bannerMotd}
                    onChange={(e) => setSecState((p) => ({ ...p, bannerMotd: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                  />
                )}
              </div>

              {/* VTY Line Hardening */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-rose-300">4. VTY Line Hardening</span>
                  <div className="inline-flex rounded-md bg-slate-950 border border-slate-800 p-0.5">
                    {(['0 15', '0 4'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSecState((p) => ({ ...p, vtyRange: r }))}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                          secState.vtyRange === r ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
                        }`}
                      >
                        line vty {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.vtyLoginLocal}
                      onChange={(e) => setSecState((p) => ({ ...p, vtyLoginLocal: e.target.checked }))}
                    />
                    login local
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.vtyTransportSsh}
                      onChange={(e) => setSecState((p) => ({ ...p, vtyTransportSsh: e.target.checked }))}
                    />
                    transport input ssh
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secState.vtyUseExecTimeout}
                      onChange={(e) => setSecState((p) => ({ ...p, vtyUseExecTimeout: e.target.checked }))}
                    />
                    exec-timeout ({secState.vtyExecMin}m {secState.vtyExecSec}s)
                  </label>
                </div>

                {!secState.vtyTransportSsh && (
                  <p className="text-xs text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Warning: Disabling transport input ssh may allow unencrypted Telnet access.
                  </p>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Management ACL (Optional — access-class &lt;acl&gt; in)</label>
                  <input
                    type="text"
                    value={secState.vtyAccessClass}
                    onChange={(e) => setSecState((p) => ({ ...p, vtyAccessClass: e.target.value }))}
                    placeholder="e.g. VTY_MGMT_IN"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 7: IPv6 ADDRESSING & STATIC ROUTING                     */}
          {/* =============================================================== */}
          {activeNav.builder === 'ipv6' && (
            <div className="mt-5 space-y-4">
              {/* Global ipv6 unicast-routing Toggle */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-teal-300 font-mono">ipv6 unicast-routing</div>
                  <div className="text-[11px] text-slate-400">Globally enable IPv6 forwarding on the router</div>
                </div>
                <input
                  type="checkbox"
                  checked={ipv6State.unicastRouting}
                  onChange={(e) => setIpv6State((p) => ({ ...p, unicastRouting: e.target.checked }))}
                  className="accent-teal-500 w-4 h-4"
                />
              </div>

              {/* 2-Tab Bar */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'interface', label: 'Interface IPv6' },
                    { id: 'static', label: 'IPv6 Static Routes' },
                  ] as { id: Ipv6TabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setIpv6State((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(`ipv6-${t.id}`);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      ipv6State.activeTab === t.id
                        ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {ipv6State.activeTab === 'interface' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Interface</label>
                      <InterfaceAutocomplete
                        value={ipv6State.iface}
                        onChange={(v) => setIpv6State((p) => ({ ...p, iface: v }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Description</label>
                      <input
                        type="text"
                        value={ipv6State.description}
                        onChange={(e) => setIpv6State((p) => ({ ...p, description: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase text-slate-400">
                      Global Unicast IPv6 Address / Prefix
                    </label>
                    <input
                      type="text"
                      value={ipv6State.globalPrefix}
                      onChange={(e) => setIpv6State((p) => ({ ...p, globalPrefix: e.target.value }))}
                      placeholder="2001:db8:acad:1::1/64"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ipv6State.eui64}
                          onChange={(e) => setIpv6State((p) => ({ ...p, eui64: e.target.checked }))}
                        />
                        eui-64
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ipv6State.noShutdown}
                          onChange={(e) => setIpv6State((p) => ({ ...p, noShutdown: e.target.checked }))}
                        />
                        no shutdown
                      </label>
                    </div>
                    {ipv6State.eui64 && !ipv6State.globalPrefix.trim().endsWith('/64') && (
                      <p className="text-[11px] text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> EUI-64 is standard on /64 prefixes.
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ipv6State.useLinkLocal}
                        onChange={(e) => setIpv6State((p) => ({ ...p, useLinkLocal: e.target.checked }))}
                      />
                      Custom Link-Local Address (<code className="font-mono text-teal-300">link-local</code>)
                    </label>
                    {ipv6State.useLinkLocal && (
                      <input
                        type="text"
                        value={ipv6State.linkLocalAddr}
                        onChange={(e) => setIpv6State((p) => ({ ...p, linkLocalAddr: e.target.value }))}
                        placeholder="fe80::1"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    )}
                  </div>
                </div>
              )}

              {ipv6State.activeTab === 'static' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-400">
                      IPv6 Static Routes ({ipv6State.routes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setIpv6State((p) => ({
                          ...p,
                          routes: [
                            ...p.routes,
                            { id: uid(), prefix: '2001:db8:acad:2::/64', nextHop: '2001:db8:acad:1::2', exitIface: '', ad: '' },
                          ],
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Route
                    </button>
                  </div>

                  {ipv6State.routes.map((r, idx) => {
                    const isLL = networkHelpers.isLinkLocalIPv6(r.nextHop);
                    const updateR = (patch: Partial<Ipv6StaticRouteEntry>) =>
                      setIpv6State((p) => ({
                        ...p,
                        routes: p.routes.map((x) => (x.id === r.id ? { ...x, ...patch } : x)),
                      }));
                    return (
                      <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="text-xs font-mono font-semibold text-teal-300">IPv6 Route #{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateR({ prefix: '::/0' })}
                              className="px-2 py-0.5 rounded bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-[11px] font-mono text-teal-300"
                            >
                              Default Route (::/0)
                            </button>
                            {ipv6State.routes.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setIpv6State((p) => ({ ...p, routes: p.routes.filter((x) => x.id !== r.id) }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Destination IPv6 Prefix</label>
                            <input
                              type="text"
                              value={r.prefix}
                              onChange={(e) => updateR({ prefix: e.target.value })}
                              placeholder="::/0 or 2001:db8:acad:2::/64"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Next-Hop IPv6 Address</label>
                            <input
                              type="text"
                              value={r.nextHop}
                              onChange={(e) => updateR({ nextHop: e.target.value })}
                              placeholder="fe80::2 or 2001:db8::2"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">
                              Exit Interface {isLL ? '(Required for fe80::)' : '(Optional)'}
                            </label>
                            <InterfaceAutocomplete
                              value={r.exitIface}
                              onChange={(v) => updateR({ exitIface: v })}
                              invalid={isLL && !r.exitIface.trim()}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Admin Distance (1–254)</label>
                            <input
                              type="text"
                              value={r.ad}
                              onChange={(e) => updateR({ ad: e.target.value })}
                              placeholder="Optional (floating static)"
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        </div>

                        {isLL && !r.exitIface.trim() && (
                          <p className="text-xs text-rose-400 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" /> Link-local next-hop detected: Cisco IOS requires an Exit Interface.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 8: SPANNING TREE (RAPID PVST+) & LAYER 2 PROTECTION     */}
          {/* =============================================================== */}
          {activeNav.builder === 'stp' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'root', label: 'STP Root Bridge' },
                    { id: 'snooping_dai', label: 'DHCP Snoop & DAI' },
                    { id: 'discovery', label: 'CDP & LLDP' },
                  ] as { id: StpTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setStpState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(t.id === 'root' ? 'stp-root' : t.id === 'snooping_dai' ? 'stp-snooping' : 'stp-discovery');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      stpState.activeTab === t.id
                        ? 'bg-lime-500/20 text-lime-300 border border-lime-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB A: STP ROOT BRIDGE */}
              {stpState.activeTab === 'root' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <label className="flex items-center justify-between cursor-pointer pb-2 border-b border-slate-800">
                    <span className="text-xs font-mono font-semibold text-lime-300">spanning-tree mode rapid-pvst</span>
                    <input
                      type="checkbox"
                      checked={stpState.rapidPvst}
                      onChange={(e) => setStpState((p) => ({ ...p, rapidPvst: e.target.checked }))}
                      className="accent-lime-500"
                    />
                  </label>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-400">VLAN Range</label>
                    <input
                      type="text"
                      value={stpState.vlanRange}
                      onChange={(e) => setStpState((p) => ({ ...p, vlanRange: e.target.value }))}
                      placeholder="1,10,20-30"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold uppercase text-slate-400">Root Role</label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                      {(
                        [
                          { id: 'primary', label: 'root primary' },
                          { id: 'secondary', label: 'root secondary' },
                          { id: 'priority', label: 'Manual Priority' },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setStpState((p) => ({ ...p, rootRole: r.id }))}
                          className={`py-1.5 rounded text-xs font-mono ${
                            stpState.rootRole === r.id ? 'bg-lime-500/20 text-lime-300 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>

                    {stpState.rootRole === 'priority' && (
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {['0', '4096', '8192', '24576', '28672', '32768'].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setStpState((p) => ({ ...p, manualPriority: val }))}
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-cyan-300"
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={stpState.manualPriority}
                          onChange={(e) => setStpState((p) => ({ ...p, manualPriority: e.target.value }))}
                          placeholder="0–61440 (multiples of 4096)"
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4 pt-3 border-t border-slate-800 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stpState.portfastDefault}
                        onChange={(e) => setStpState((p) => ({ ...p, portfastDefault: e.target.checked }))}
                      />
                      spanning-tree portfast default
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stpState.bpduguardDefault}
                        onChange={(e) => setStpState((p) => ({ ...p, bpduguardDefault: e.target.checked }))}
                      />
                      spanning-tree portfast bpduguard default
                    </label>
                  </div>
                </div>
              )}

              {/* TAB B: DHCP SNOOPING & DAI */}
              {stpState.activeTab === 'snooping_dai' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-slate-200">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stpState.enableSnooping}
                        onChange={(e) => setStpState((p) => ({ ...p, enableSnooping: e.target.checked }))}
                      />
                      Enable DHCP Snooping
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stpState.enableDai}
                        onChange={(e) => setStpState((p) => ({ ...p, enableDai: e.target.checked }))}
                      />
                      Enable Dynamic ARP Inspection (DAI)
                    </label>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-400">Untrusted Access VLANs</label>
                    <input
                      type="text"
                      value={stpState.untrustedVlans}
                      onChange={(e) => setStpState((p) => ({ ...p, untrustedVlans: e.target.value }))}
                      placeholder="10,20,30-35"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                    />
                  </div>

                  {stpState.enableSnooping && (
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                      <label className="flex items-center gap-2 text-xs font-mono text-cyan-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={stpState.noInfoOption}
                          onChange={(e) => setStpState((p) => ({ ...p, noInfoOption: e.target.checked }))}
                        />
                        no ip dhcp snooping information option
                      </label>
                      <p className="text-[11px] text-slate-400 pl-5">
                        Recommended for standalone switches without a DHCP relay agent to prevent Option 82 packet drops.
                      </p>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-300">Trusted Uplink Interfaces</span>
                      <button
                        type="button"
                        onClick={() =>
                          setStpState((p) => ({ ...p, trustedIfaces: [...p.trustedIfaces, { id: uid(), iface: '' }] }))
                        }
                        className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Uplink
                      </button>
                    </div>
                    {stpState.trustedIfaces.map((t) => (
                      <div key={t.id} className="flex items-center gap-2">
                        <InterfaceAutocomplete
                          value={t.iface}
                          onChange={(val) =>
                            setStpState((p) => ({
                              ...p,
                              trustedIfaces: p.trustedIfaces.map((x) => (x.id === t.id ? { ...x, iface: val } : x)),
                            }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStpState((p) => ({ ...p, trustedIfaces: p.trustedIfaces.filter((x) => x.id !== t.id) }))
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB C: DISCOVERY PROTOCOLS (CDP & LLDP) */}
              {stpState.activeTab === 'discovery' && (
                <div className="space-y-4">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap gap-6 text-xs text-slate-200">
                    <label className="flex items-center gap-2 cursor-pointer font-mono">
                      <input
                        type="checkbox"
                        checked={stpState.globalCdpRun}
                        onChange={(e) => setStpState((p) => ({ ...p, globalCdpRun: e.target.checked }))}
                      />
                      {stpState.globalCdpRun ? 'cdp run' : 'no cdp run'}
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-mono">
                      <input
                        type="checkbox"
                        checked={stpState.globalLldpRun}
                        onChange={(e) => setStpState((p) => ({ ...p, globalLldpRun: e.target.checked }))}
                      />
                      {stpState.globalLldpRun ? 'lldp run' : 'no lldp run'}
                    </label>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-400">Per-Interface Discovery Rules</span>
                      <button
                        type="button"
                        onClick={() =>
                          setStpState((p) => ({
                            ...p,
                            discoveryIfaces: [
                              ...p.discoveryIfaces,
                              { id: uid(), iface: 'GigabitEthernet1/0/2', cdpEnable: false, lldpTransmit: false, lldpReceive: false },
                            ],
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Interface
                      </button>
                    </div>

                    {stpState.discoveryIfaces.map((d) => {
                      const updateD = (patch: Partial<DiscoveryIfaceEntry>) =>
                        setStpState((p) => ({
                          ...p,
                          discoveryIfaces: p.discoveryIfaces.map((x) => (x.id === d.id ? { ...x, ...patch } : x)),
                        }));
                      return (
                        <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
                          <div className="flex items-center gap-2">
                            <InterfaceAutocomplete value={d.iface} onChange={(v) => updateD({ iface: v })} />
                            <button
                              type="button"
                              onClick={() => updateD({ cdpEnable: false, lldpTransmit: false, lldpReceive: false })}
                              className="px-2 py-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-[11px] text-rose-300 shrink-0"
                            >
                              Harden Edge Port
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStpState((p) => ({ ...p, discoveryIfaces: p.discoveryIfaces.filter((x) => x.id !== d.id) }))
                              }
                              className="p-1.5 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-4 text-xs text-slate-300 font-mono">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={d.cdpEnable}
                                onChange={(e) => updateD({ cdpEnable: e.target.checked })}
                              />
                              cdp enable
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={d.lldpTransmit}
                                onChange={(e) => updateD({ lldpTransmit: e.target.checked })}
                              />
                              lldp transmit
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={d.lldpReceive}
                                onChange={(e) => updateD({ lldpReceive: e.target.checked })}
                              />
                              lldp receive
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 9: HSRP (FHRP) & IOS DHCP SERVER                        */}
          {/* =============================================================== */}
          {activeNav.builder === 'hsrp_dhcp' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'hsrp', label: 'HSRP (FHRP)' },
                    { id: 'dhcp', label: 'IOS DHCP Server' },
                  ] as { id: HsrpDhcpTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setHsrpDhcpState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(t.id === 'hsrp' ? 'hsrp-fhrp' : 'dhcp-server');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      hsrpDhcpState.activeTab === t.id
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB A: HSRP */}
              {hsrpDhcpState.activeTab === 'hsrp' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Interface / SVI</label>
                      <InterfaceAutocomplete
                        value={hsrpDhcpState.hsrpIface}
                        onChange={(v) => setHsrpDhcpState((p) => ({ ...p, hsrpIface: v }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">Virtual IP (VIP)</label>
                      <input
                        type="text"
                        value={hsrpDhcpState.hsrpVip}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpVip: e.target.value }))}
                        placeholder="10.10.10.1"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-400">
                        Group Number ({hsrpDhcpState.hsrpVersion2 ? '0–4095' : '0–255'})
                      </label>
                      <input
                        type="text"
                        value={hsrpDhcpState.hsrpGroup}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpGroup: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold uppercase text-slate-400">Priority (0–255)</label>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setHsrpDhcpState((p) => ({ ...p, hsrpPriority: '110', hsrpPreempt: true }))}
                            className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-mono"
                          >
                            Active 110
                          </button>
                          <button
                            type="button"
                            onClick={() => setHsrpDhcpState((p) => ({ ...p, hsrpPriority: '100' }))}
                            className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono"
                          >
                            Standby 100
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={hsrpDhcpState.hsrpPriority}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpPriority: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-800 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hsrpDhcpState.hsrpVersion2}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpVersion2: e.target.checked }))}
                      />
                      standby version 2
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hsrpDhcpState.hsrpPreempt}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpPreempt: e.target.checked }))}
                      />
                      preempt
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hsrpDhcpState.hsrpTrackEnabled}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, hsrpTrackEnabled: e.target.checked }))}
                      />
                      Interface Tracking
                    </label>
                  </div>

                  {hsrpDhcpState.hsrpTrackEnabled && (
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase text-indigo-300">Tracked Uplink Interfaces</span>
                        <button
                          type="button"
                          onClick={() =>
                            setHsrpDhcpState((p) => ({
                              ...p,
                              hsrpTracks: [...p.hsrpTracks, { id: uid(), iface: 'GigabitEthernet0/1', decrement: '20' }],
                            }))
                          }
                          className="text-xs text-cyan-400 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Track
                        </button>
                      </div>
                      {hsrpDhcpState.hsrpTracks.map((tr) => (
                        <div key={tr.id} className="flex items-center gap-2">
                          <InterfaceAutocomplete
                            value={tr.iface}
                            onChange={(v) =>
                              setHsrpDhcpState((p) => ({
                                ...p,
                                hsrpTracks: p.hsrpTracks.map((x) => (x.id === tr.id ? { ...x, iface: v } : x)),
                              }))
                            }
                          />
                          <input
                            type="text"
                            value={tr.decrement}
                            onChange={(e) =>
                              setHsrpDhcpState((p) => ({
                                ...p,
                                hsrpTracks: p.hsrpTracks.map((x) => (x.id === tr.id ? { ...x, decrement: e.target.value } : x)),
                              }))
                            }
                            placeholder="Dec (20)"
                            className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-xs font-mono text-slate-100 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setHsrpDhcpState((p) => ({ ...p, hsrpTracks: p.hsrpTracks.filter((x) => x.id !== tr.id) }))
                            }
                            className="p-1 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB B: IOS DHCP SERVER */}
              {hsrpDhcpState.activeTab === 'dhcp' && (
                <div className="space-y-4">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-300">Excluded Address Ranges</span>
                      <button
                        type="button"
                        onClick={() =>
                          setHsrpDhcpState((p) => ({
                            ...p,
                            dhcpExcluded: [...p.dhcpExcluded, { id: uid(), startIp: '192.168.10.250', endIp: '192.168.10.254' }],
                          }))
                        }
                        className="text-xs text-cyan-400 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Range
                      </button>
                    </div>
                    {hsrpDhcpState.dhcpExcluded.map((ex) => (
                      <div key={ex.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={ex.startIp}
                          onChange={(e) =>
                            setHsrpDhcpState((p) => ({
                              ...p,
                              dhcpExcluded: p.dhcpExcluded.map((x) => (x.id === ex.id ? { ...x, startIp: e.target.value } : x)),
                            }))
                          }
                          placeholder="Start IP"
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                        />
                        <input
                          type="text"
                          value={ex.endIp}
                          onChange={(e) =>
                            setHsrpDhcpState((p) => ({
                              ...p,
                              dhcpExcluded: p.dhcpExcluded.map((x) => (x.id === ex.id ? { ...x, endIp: e.target.value } : x)),
                            }))
                          }
                          placeholder="End IP (optional)"
                          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setHsrpDhcpState((p) => ({
                              ...p,
                              dhcpExcluded: p.dhcpExcluded.filter((x) => x.id !== ex.id),
                            }))
                          }
                          className="p-1 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Pool Name</label>
                        <input
                          type="text"
                          value={hsrpDhcpState.dhcpPoolName}
                          onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpPoolName: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Network CIDR</label>
                        <input
                          type="text"
                          value={hsrpDhcpState.dhcpNetworkCidr}
                          onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpNetworkCidr: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Default Gateway (default-router)</label>
                        <input
                          type="text"
                          value={hsrpDhcpState.dhcpDefaultRouter}
                          onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpDefaultRouter: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">DNS Server</label>
                        <input
                          type="text"
                          value={hsrpDhcpState.dhcpDnsServer}
                          onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpDnsServer: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Domain Name (Optional)</label>
                      <input
                        type="text"
                        value={hsrpDhcpState.dhcpDomainName}
                        onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpDomainName: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase text-slate-400">Lease Duration</span>
                        <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hsrpDhcpState.dhcpLeaseInfinite}
                            onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpLeaseInfinite: e.target.checked }))}
                          />
                          lease infinite
                        </label>
                      </div>
                      {!hsrpDhcpState.dhcpLeaseInfinite && (
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={hsrpDhcpState.dhcpLeaseDays}
                            onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpLeaseDays: e.target.value }))}
                            placeholder="Days"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          <input
                            type="text"
                            value={hsrpDhcpState.dhcpLeaseHours}
                            onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpLeaseHours: e.target.value }))}
                            placeholder="Hours"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          <input
                            type="text"
                            value={hsrpDhcpState.dhcpLeaseMins}
                            onChange={(e) => setHsrpDhcpState((p) => ({ ...p, dhcpLeaseMins: e.target.value }))}
                            placeholder="Mins"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* BUILDER 10: MANAGEMENT SERVICES & AAA                           */}
          {/* =============================================================== */}
          {activeNav.builder === 'mgmt_aaa' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(
                  [
                    { id: 'ntp_syslog_snmp', label: 'NTP, Syslog & SNMP' },
                    { id: 'aaa', label: 'AAA (TACACS+ / RADIUS)' },
                  ] as { id: MgmtAaaTabId; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setMgmtAaaState((p) => ({ ...p, activeTab: t.id }));
                      setActiveNavId(t.id === 'ntp_syslog_snmp' ? 'mgmt-ntp-syslog-snmp' : 'mgmt-aaa');
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition ${
                      mgmtAaaState.activeTab === t.id
                        ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB A: NTP, SYSLOG & SNMP */}
              {mgmtAaaState.activeTab === 'ntp_syslog_snmp' && (
                <div className="space-y-4">
                  {/* NTP */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="text-xs font-semibold uppercase text-fuchsia-300">1. NTP Time Synchronization</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Primary NTP Server</label>
                        <input
                          type="text"
                          value={mgmtAaaState.ntpPrimary}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, ntpPrimary: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Secondary NTP Server (Optional)</label>
                        <input
                          type="text"
                          value={mgmtAaaState.ntpSecondary}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, ntpSecondary: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mgmtAaaState.ntpPrimaryPrefer}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, ntpPrimaryPrefer: e.target.checked }))}
                      />
                      Mark primary NTP server as <code className="font-mono text-cyan-300">prefer</code>
                    </label>
                  </div>

                  {/* Syslog */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="text-xs font-semibold uppercase text-fuchsia-300">2. Syslog Logging</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Syslog Collector IP</label>
                        <input
                          type="text"
                          value={mgmtAaaState.syslogHost}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, syslogHost: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Severity Trap Level</label>
                        <select
                          value={mgmtAaaState.syslogTrap}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, syslogTrap: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-cyan-300 outline-none"
                        >
                          {[
                            'emergencies',
                            'alerts',
                            'critical',
                            'errors',
                            'warnings',
                            'notifications',
                            'informational',
                            'debugging',
                          ].map((lvl, idx) => (
                            <option key={lvl} value={lvl}>
                              {idx} — {lvl}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mgmtAaaState.serviceTimestamps}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, serviceTimestamps: e.target.checked }))}
                      />
                      service timestamps log datetime msec
                    </label>
                  </div>

                  {/* SNMP */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-fuchsia-300">3. SNMP Monitoring</span>
                      <div className="inline-flex rounded-md bg-slate-950 border border-slate-800 p-0.5">
                        {(['v2c', 'v3', 'disabled'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMgmtAaaState((p) => ({ ...p, snmpMode: m }))}
                            className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                              mgmtAaaState.snmpMode === m ? 'bg-fuchsia-500/20 text-fuchsia-300' : 'text-slate-400'
                            }`}
                          >
                            {m === 'disabled' ? 'Off' : `SNMP${m}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {mgmtAaaState.snmpMode === 'v2c' && (
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={mgmtAaaState.snmpCommunity}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpCommunity: e.target.value }))}
                          placeholder="Community string"
                          className="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                        <select
                          value={mgmtAaaState.snmpAccess}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpAccess: e.target.value as 'RO' | 'RW' }))}
                          className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs font-mono text-cyan-300 outline-none"
                        >
                          <option value="RO">RO</option>
                          <option value="RW">RW</option>
                        </select>
                      </div>
                    )}

                    {mgmtAaaState.snmpMode === 'v3' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={mgmtAaaState.snmpV3Group}
                            onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3Group: e.target.value }))}
                            placeholder="Group Name"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          <input
                            type="text"
                            value={mgmtAaaState.snmpV3User}
                            onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3User: e.target.value }))}
                            placeholder="Username"
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                          />
                          <select
                            value={mgmtAaaState.snmpV3SecLevel}
                            onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3SecLevel: e.target.value as 'priv' | 'auth' | 'noauth' }))}
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                          >
                            <option value="priv">priv (auth+enc)</option>
                            <option value="auth">auth only</option>
                            <option value="noauth">noauth</option>
                          </select>
                        </div>
                        {mgmtAaaState.snmpV3SecLevel !== 'noauth' && (
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={mgmtAaaState.snmpV3AuthProto}
                              onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3AuthProto: e.target.value as 'sha' | 'md5' }))}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                            >
                              <option value="sha">SHA</option>
                              <option value="md5">MD5</option>
                            </select>
                            <input
                              type="text"
                              value={mgmtAaaState.snmpV3AuthPass}
                              onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3AuthPass: e.target.value }))}
                              placeholder="Auth Password (8+ chars)"
                              className="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        )}
                        {mgmtAaaState.snmpV3SecLevel === 'priv' && (
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={mgmtAaaState.snmpV3PrivProto}
                              onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3PrivProto: e.target.value as 'aes 128' | 'aes 256' | 'des' }))}
                              className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300 outline-none"
                            >
                              <option value="aes 128">AES 128</option>
                              <option value="aes 256">AES 256</option>
                              <option value="des">DES</option>
                            </select>
                            <input
                              type="text"
                              value={mgmtAaaState.snmpV3PrivPass}
                              onChange={(e) => setMgmtAaaState((p) => ({ ...p, snmpV3PrivPass: e.target.value }))}
                              placeholder="Priv Password (8+ chars)"
                              className="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 outline-none"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB B: AAA (TACACS+ & RADIUS) */}
              {mgmtAaaState.activeTab === 'aaa' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Always ensure a local admin account exists and test login in a second session before closing your active SSH window.</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs font-mono text-fuchsia-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mgmtAaaState.aaaNewModel}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaNewModel: e.target.checked }))}
                      />
                      aaa new-model
                    </label>
                    <div className="inline-flex rounded-md bg-slate-950 border border-slate-800 p-0.5">
                      {(['tacacs', 'radius'] as const).map((pr) => (
                        <button
                          key={pr}
                          type="button"
                          onClick={() => setMgmtAaaState((p) => ({ ...p, aaaProtocol: pr }))}
                          className={`px-3 py-1 rounded text-xs font-mono uppercase ${
                            mgmtAaaState.aaaProtocol === pr ? 'bg-fuchsia-500/20 text-fuchsia-300' : 'text-slate-400'
                          }`}
                        >
                          {pr === 'tacacs' ? 'TACACS+' : 'RADIUS'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Server Name</label>
                      <input
                        type="text"
                        value={mgmtAaaState.aaaServerName}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaServerName: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Server IPv4</label>
                      <input
                        type="text"
                        value={mgmtAaaState.aaaServerIp}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaServerIp: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">Shared Secret Key</label>
                      <div className="relative">
                        <input
                          type={showSecret ? 'text' : 'password'}
                          value={mgmtAaaState.aaaServerKey}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaServerKey: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-xs font-mono text-slate-100 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSecret((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 space-y-2.5">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mgmtAaaState.aaaUseCustomGroup}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaUseCustomGroup: e.target.checked }))}
                      />
                      Define Custom AAA Server Group
                    </label>
                    {mgmtAaaState.aaaUseCustomGroup && (
                      <input
                        type="text"
                        value={mgmtAaaState.aaaGroupName}
                        onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaGroupName: e.target.value }))}
                        placeholder="TACACS_SERVERS"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 outline-none"
                      />
                    )}

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mgmtAaaState.aaaAuthLoginDefault}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaAuthLoginDefault: e.target.checked }))}
                        />
                        aaa authentication login default
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mgmtAaaState.aaaAuthzExecDefault}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaAuthzExecDefault: e.target.checked }))}
                        />
                        aaa authorization exec default
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mgmtAaaState.aaaAcctExecDefault}
                          onChange={(e) => setMgmtAaaState((p) => ({ ...p, aaaAcctExecDefault: e.target.checked }))}
                        />
                        aaa accounting exec default
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* PANE 3: STICKY LIVE CLI PREVIEW */}
        <aside className={`lg:col-span-4 xl:col-span-5 bg-slate-950 p-4 sm:p-5 ${mobileTab === 'cli' ? 'block' : 'hidden lg:block'}`}>
          <div className="lg:sticky lg:top-[76px] flex flex-col gap-3.5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Live CLI Preview
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadCfg}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .cfg
                  </button>
                  <button
                    onClick={handleCopyCLI}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      copied ? 'bg-emerald-500 text-slate-950' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy CLI'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => setWrapConfT((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 ${
                    wrapConfT
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Wrap conf t / end
                </button>
                <button
                  onClick={() => setIncludeVerification((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 ${
                    includeVerification
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Verification
                </button>
                <button
                  onClick={() => setIncludeRollback((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 ${
                    includeRollback
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Rollback (no ...)
                </button>
                <button
                  onClick={() => setAnnotateSyntax((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
                    annotateSyntax
                      ? 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Annotate Syntax
                </button>
              </div>
            </div>

            {validationIssues.length > 0 && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationIssues.length} Validation {validationIssues.length === 1 ? 'Issue' : 'Issues'}
                </div>
                <ul className="list-disc list-inside text-[11px] text-rose-200/90 max-h-24 overflow-y-auto">
                  {validationIssues.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-[#050810] shadow-2xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-1 text-slate-400">{activeNav.id}.cfg</span>
                </div>
                <div className="flex items-center gap-2">
                  {annotateSyntax && (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-sans text-amber-300">
                      <BookOpen className="w-3 h-3" />
                      Annotations visible • Excluded from Copy &amp; .cfg
                    </span>
                  )}
                  <span className="text-slate-500">{generatedLines.length} lines</span>
                </div>
              </div>

              <div className="p-4 overflow-x-auto max-h-[calc(100vh-280px)] overflow-y-auto font-mono text-xs sm:text-[13px] leading-relaxed">
                <table className="w-full border-collapse">
                  <tbody>
                    {generatedLines.map((line, i) => {
                      const explanation = annotateSyntax ? explainIosLine(line) : null;
                      return (
                        <React.Fragment key={i}>
                          <tr className="hover:bg-slate-800/30">
                            <td className="select-none pr-4 text-right text-slate-600 w-8 align-top">{i + 1}</td>
                            <td className="whitespace-pre">{highlightIOSLine(line)}</td>
                          </tr>
                          {explanation && (
                            <tr>
                              <td className="select-none" />
                              <td className="pb-2 pt-0.5">
                                <div className="flex items-start gap-1.5 pl-2.5 py-1 border-l-2 border-cyan-500/40 bg-slate-900/60 rounded-r text-[11px] font-sans text-slate-400 leading-snug whitespace-normal">
                                  <span className="text-cyan-400 font-mono select-none">↳</span>
                                  <span>{explanation}</span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* GLOBAL COMMAND PALETTE MODAL (Cmd+K / Ctrl+K) */}
      {paletteOpen && (
        <div
          onClick={() => setPaletteOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-950 border-b border-slate-800">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" />
              <input
                ref={paletteInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setPaletteIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setPaletteIdx((p) => (p + 1) % Math.max(paletteResults.length, 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setPaletteIdx((p) => (p - 1 < 0 ? Math.max(paletteResults.length - 1, 0) : p - 1));
                  } else if (e.key === 'Enter' && paletteResults[paletteIdx]) {
                    e.preventDefault();
                    executePaletteItem(paletteResults[paletteIdx]);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setPaletteOpen(false);
                  }
                }}
                placeholder="Jump to template, Cisco IOS task, or action (e.g. portfast, block port, bgp, ssh)..."
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 hover:text-white border border-slate-700"
              >
                ESC
              </button>
            </div>

            <ul ref={paletteListRef} className="max-h-[55vh] overflow-y-auto divide-y divide-slate-800/80">
              {paletteResults.length === 0 ? (
                <li className="px-5 py-10 text-center text-xs text-slate-400">
                  No matching templates, Cisco IOS commands, or actions for &ldquo;{paletteQuery}&rdquo;.
                </li>
              ) : (
                paletteResults.map((item, idx) => {
                  const isActive = idx === paletteIdx;
                  return (
                    <li
                      key={item.id}
                      onMouseEnter={() => setPaletteIdx(idx)}
                      onClick={() => executePaletteItem(item)}
                      className={`px-4 py-3 cursor-pointer flex items-center justify-between gap-3 transition ${
                        isActive ? 'bg-cyan-500/15' : 'hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              item.actionId
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                : 'bg-slate-800 text-cyan-300 border-slate-700'
                            }`}
                          >
                            {item.actionId && <Zap className="w-2.5 h-2.5 inline mr-1 -mt-0.5" />}
                            {item.category}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                            {highlightMatch(item.title, paletteQuery)}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          {highlightMatch(item.snippet, paletteQuery)}
                        </div>
                      </div>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono shrink-0">
                          <CornerDownLeft className="w-3 h-3" />
                          Enter
                        </span>
                      )}
                    </li>
                  );
                })
              )}
            </ul>

            <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span>↑↓ Navigate · Enter Jump &amp; Focus Form · Esc Close</span>
              <span className="font-mono text-cyan-400">{paletteResults.length} results</span>
            </div>
          </div>
        </div>
      )}

      <CidrToolkitModal
        open={cidrModalOpen}
        onClose={() => setCidrModalOpen(false)}
        onCopy={(txt) => {
          navigator.clipboard.writeText(txt);
          showToast(`Copied: ${txt}`);
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-200 text-xs font-medium shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          {toast}
        </div>
      )}
    </div>
  );
}