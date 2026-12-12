# IOS Forge

**IOS Forge** is a responsive, dark-mode Cisco IOS configuration template generator and CLI autocomplete workspace built for network administrators and CCNA/CCNP engineers. It is configured for edge deployment on **Cloudflare Workers with Static Assets**.

🔗 **Live Demo:** [https://ios-forge.mkcs121.workers.dev](https://ios-forge.mkcs121.workers.dev)

## Features

### 3-Pane Network Engineer Workspace

* **Searchable Sidebar & Persistence:** Filter across 10 Cisco IOS categories with `localStorage`-persisted **Favorites** and **Recent** templates.
* **Dynamic Form Builder:** Real-time validation for IPv4/IPv6 addresses, CIDR/Wildcard conversion, VLAN IDs (`1–4094` with reserved VLAN `1002–1005` warnings), TCP/UDP ports, ASNs, and STP priorities.
* **Sticky Live CLI Preview:** Syntax-highlighted monospace terminal that updates in real time with one-click copy (`Ctrl+Shift+C` / `Cmd+Shift+C`) and `.cfg` file download.

### Power-User Tools

* **Global Command Palette (`Cmd+K` / `Ctrl+K`):** Fuzzy-search across all templates, Cisco IOS tasks (e.g., `portfast`, `block port`, `nat overload`, `default route`, `ssh`), and workspace actions.
* **Interactive "Annotate Syntax" Toggle:** Displays inline explanations beneath each generated IOS command without polluting copied or downloaded CLI output.
* **Terminal Output Controls:** Toggle `conf t` / `end` session wrapping, `show ...` verification commands, and exact `no ...` rollback scripts.
* **CIDR & Wildcard Toolkit:** Built-in calculator for instant CIDR ↔ Subnet Mask ↔ Cisco Wildcard Mask conversions.

### Supported Cisco IOS Categories

1. **Access Control Lists (ACLs):** Standard & Extended (Named/Numbered), multi-rule ACE builder, remarks, sequence numbers, and `ip access-group` interface binding.
2. **VLANs & Switching:** Bulk VLAN creation, Access Ports (PortFast, BPDU Guard, Port Security), 802.1Q Trunks, and EtherChannel (LACP/PAgP/Static).
3. **Layer 3 Interfaces & SVI:** Routed interfaces (`no switchport`), SVIs, primary/secondary IPv4 CIDR conversion, and `ip helper-address` DHCP relays.
4. **Routing:** Static & Default Routes, OSPFv2 (Global Process & Interface Tuning), OSPFv3 (IPv6), EIGRP (Classic & Named Mode), and BGP Peering.
5. **NAT / PAT:** PAT (NAT Overload) with auto-generated ACLs, plus Static 1-to-1 NAT & TCP/UDP Port Forwarding.
6. **Device Security & SSHv2:** Hostname, domain, local admin `privilege 15 secret`, 2048/4096-bit RSA keys, `ip ssh version 2`, and VTY lockdown.
7. **IPv6 Addressing & Static Routing:** `ipv6 unicast-routing`, Global Unicast (`eui-64`), custom `fe80::` Link-Local addresses, and IPv6 static/default routes.
8. **Spanning Tree & Layer 2 Protection:** Rapid PVST+ Root Bridge, global PortFast/BPDU Guard, DHCP Snooping & DAI, and CDP/LLDP hardening.
9. **HSRP & IOS DHCP Server:** HSRPv2 virtual gateways with `preempt` and uplink tracking, plus IOS DHCP excluded ranges and pools.
10. **Management Services & AAA:** NTP, Syslog severity traps with millisecond timestamps, SNMPv2c/SNMPv3 (`priv aes 128`), and AAA (`tacacs server` / `radius server`).

## Project Structure

```text
ios-forge/
├── IOSForge.tsx        # Main application: 3-pane workspace, 10 IOS builders, helpers & CLI engine
├── main.tsx            # React DOM entry point mounting IOSForge
├── index.html          # HTML shell with dark-mode defaults and module script entry
├── index.css           # Tailwind CSS v4 entry stylesheet
├── package.json        # Dependencies and npm/Vite/Wrangler scripts
├── vite.config.ts      # Vite configuration with React and Tailwind CSS plugins
├── tsconfig.json       # TypeScript compiler configuration
├── wrangler.jsonc      # Cloudflare Workers Static Assets & SPA routing configuration
├── .gitignore          # Ignores node_modules, dist, and .wrangler
└── README.md           # Project documentation
```

## Tech Stack

* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
* **Edge Hosting:** Cloudflare Workers with Static Assets (`wrangler`)

## Installation & Local Development

### Prerequisites

* [Node.js](https://nodejs.org/) v18 or higher
* `npm` (included with Node.js)

### Setup Steps

1. **Clone the repository**

   ```bash
   git clone https://github.com/<your-username>/ios-forge.git
   cd ios-forge
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start the development server**

   ```bash
   npm run dev
   ```

   Open the local URL shown in your terminal (typically `http://localhost:5173`).

4. **Build for production**

   ```bash
   npm run build
   ```

## Deployment (Cloudflare Workers)

IOS Forge is pre-configured for **Cloudflare Workers with Static Assets** via `wrangler.jsonc`:

```jsonc
{
  "name": "ios-forge",
  "compatibility_date": "2026-12-12",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

### Deploy via CLI

```bash
npx wrangler login
npm run build
npx wrangler deploy
```

### Deploy via Cloudflare Dashboard

1. Push your repository to GitHub or GitLab.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create application → Import an existing Git repository**.
3. Set the **Build command** to `npm run build` and the **Deploy command** to `npx wrangler deploy`.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Cmd+K` / `Ctrl+K` | Open Global Command Palette |
| `Ctrl+Shift+C` / `Cmd+Shift+C` | Copy generated Cisco IOS CLI to clipboard |
| `Esc` | Close active modal or autocomplete dropdown |

## License

This project is licensed under the MIT License.
