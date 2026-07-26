import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

type Options = {
  allowDevelopmentLoopback?: boolean;
  resolve?: (hostname: string) => Promise<string[]>;
};

function ipv4Number(address: string): number {
  return address.split(".").reduce((value, part) => (value << 8) + Number(part), 0) >>> 0;
}

function inIpv4Range(address: string, base: string, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipv4Number(address) & mask) === (ipv4Number(base) & mask);
}

export function isUnsafeAddress(address: string): boolean {
  if (isIP(address) === 4) {
    return [
      ["0.0.0.0", 8],
      ["10.0.0.0", 8],
      ["100.64.0.0", 10],
      ["127.0.0.0", 8],
      ["169.254.0.0", 16],
      ["172.16.0.0", 12],
      ["192.0.0.0", 24],
      ["192.168.0.0", 16],
      ["224.0.0.0", 4],
      ["240.0.0.0", 4]
    ].some(([base, prefix]) => inIpv4Range(address, String(base), Number(prefix)));
  }
  if (isIP(address) === 6) {
    const normalized = address.toLowerCase();
    return (
      normalized === "::" ||
      normalized === "::1" ||
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      /^fe[89ab]/.test(normalized) ||
      normalized.startsWith("ff") ||
      normalized.startsWith("::ffff:127.") ||
      normalized.startsWith("::ffff:10.") ||
      normalized.startsWith("::ffff:192.168.")
    );
  }
  return true;
}

async function defaultResolve(hostname: string): Promise<string[]> {
  if (isIP(hostname)) {
    return [hostname];
  }
  const records = await lookup(hostname, { all: true, verbatim: true });
  return records.map((record) => record.address);
}

export async function validateAiBaseUrl(rawUrl: string, options: Options = {}): Promise<string> {
  const url = new URL(rawUrl.trim());
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("AI Base URL cannot contain credentials, query parameters, or fragments");
  }
  const resolve = options.resolve ?? defaultResolve;
  const addresses = await resolve(url.hostname);
  const loopbackOnly = addresses.length > 0 && addresses.every((address) =>
    isIP(address) === 4 ? inIpv4Range(address, "127.0.0.0", 8) : address === "::1"
  );
  const developmentLoopback =
    options.allowDevelopmentLoopback === true && url.protocol === "http:" && loopbackOnly;
  if (url.protocol !== "https:" && !developmentLoopback) {
    throw new Error("AI Base URL must use HTTPS");
  }
  if (!developmentLoopback && (addresses.length === 0 || addresses.some(isUnsafeAddress))) {
    throw new Error("AI Base URL resolves to a blocked network address");
  }
  return url.toString().replace(/\/$/, "");
}
