import { networkInterfaces } from "node:os";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Interface virtual (VPN, AirDrop, VM) tidak dipakai untuk link ke HP. */
const VIRTUAL = /^(utun|llw|awdl|anpi|gif|stf|bridge|vmnet|vboxnet|docker|tun|tap)/;

function rank(address: string): number {
  if (address.startsWith("192.168.")) return 0;
  if (address.startsWith("10.")) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return 2;
  return 3;
}

/** IPv4 LAN laptop ini — alamat yang bisa dibuka dari HP di Wi-Fi yang sama. */
export function lanAddress(): string | null {
  const found: string[] = [];

  for (const [name, infos] of Object.entries(networkInterfaces())) {
    if (VIRTUAL.test(name)) continue;
    for (const info of infos ?? []) {
      if (info.family !== "IPv4" || info.internal) continue;
      if (info.address.startsWith("169.254.")) continue;
      found.push(info.address);
    }
  }

  found.sort((a, b) => rank(a) - rank(b));
  return found[0] ?? null;
}

/**
 * Alamat publik untuk link share. Kalau booth dibuka lewat `localhost`,
 * host itu diganti IP LAN supaya HP bisa membuka linknya.
 */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  if (!LOCAL_HOSTS.has(url.hostname)) return url.origin;

  const lan = lanAddress();
  if (!lan) return url.origin;

  const port = url.port ? `:${url.port}` : "";
  return `${url.protocol}//${lan}${port}`;
}
