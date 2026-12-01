/**
 * Protection SSRF de `/api/news/fetch` (section 3.3) : seules les URL `http(s)` publiques
 * passent. Refus de `localhost`, des noms sans domaine, des IP privées, réservées ou locales,
 * y compris quand un nom public se résout vers elles. Code serveur.
 *
 * Limite connue : entre la résolution et la connexion, un DNS malveillant peut changer de
 * réponse (« DNS rebinding »). Chaque redirection est revérifiée ; la fenêtre reste étroite.
 */
import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

export class NewsFetchError extends Error {}

export type Lookup = (hostname: string) => Promise<string[]>;

export const defaultLookup: Lookup = async (hostname) =>
  (await dnsLookup(hostname, { all: true, verbatim: true })).map((a) => a.address);

const V4_BLOCKS: [string, number][] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

const v4ToInt = (ip: string) => ip.split(".").reduce((acc, part) => acc * 256 + Number(part), 0);

function privateV4(ip: string): boolean {
  const value = v4ToInt(ip);
  return V4_BLOCKS.some(([base, bits]) => {
    const size = 2 ** (32 - bits);
    const start = v4ToInt(base);
    return value >= start && value < start + size;
  });
}

/** Huit groupes de 16 bits, IPv4 finale convertie. */
function expandV6(ip: string): number[] {
  let text = ip.toLowerCase().split("%")[0]!;
  const v4 = text.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const n = v4ToInt(v4[1]!);
    text = `${text.slice(0, -v4[1]!.length)}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const [head, tail] = text.split("::") as [string, string | undefined];
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const fill = tail === undefined ? [] : Array(8 - left.length - right.length).fill("0");
  return [...left, ...fill, ...right].map((g) => parseInt(g || "0", 16));
}

function privateV6(ip: string): boolean {
  const g = expandV6(ip);
  if (g.length !== 8 || g.some((x) => Number.isNaN(x))) return true;
  if (g.every((x) => x === 0)) return true; // ::
  if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1
  // IPv4 mappée (::ffff:a.b.c.d) ou NAT64 (64:ff9b::/96) : on juge l'IPv4.
  const embedded = `${g[6]! >> 8}.${g[6]! & 255}.${g[7]! >> 8}.${g[7]! & 255}`;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return privateV4(embedded);
  if (g[0] === 0x64 && g[1] === 0xff9b) return privateV4(embedded);
  const first = g[0]!;
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7, adresses locales uniques
    (first & 0xffc0) === 0xfe80 || // fe80::/10, lien local
    (first & 0xff00) === 0xff00 || // multicast
    (first === 0x2001 && g[1] === 0x0db8) // documentation
  );
}

/** Vrai pour toute adresse qui n'est pas publique (privée, locale, réservée, illisible). */
export function isPrivateAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return privateV4(ip);
  if (version === 6) return privateV6(ip);
  return true;
}

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa"];

/** Vérifie l'URL et la résolution de son nom. Lève `NewsFetchError` sinon. */
export async function assertPublicUrl(raw: string, lookup: Lookup = defaultLookup): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new NewsFetchError("Adresse invalide.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new NewsFetchError("Seules les adresses http et https sont acceptées.");
  if (url.username || url.password)
    throw new NewsFetchError("Adresse refusée : identifiants dans l'URL.");
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const refuse = () => {
    throw new NewsFetchError("Adresse refusée : réseau local ou privé.");
  };
  if (isIP(host)) {
    if (isPrivateAddress(host)) refuse();
    return url;
  }
  if (host === "localhost" || !host.includes(".") || BLOCKED_SUFFIXES.some((s) => host.endsWith(s)))
    refuse();
  let addresses: string[];
  try {
    addresses = await lookup(host);
  } catch {
    throw new NewsFetchError("Nom de domaine introuvable.");
  }
  if (!addresses.length || addresses.some(isPrivateAddress)) refuse();
  return url;
}
