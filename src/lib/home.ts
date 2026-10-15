import defaults from "../../wordpress/home-defaults.json";
export type HomeContent = typeof defaults;
export const defaultHome: HomeContent = defaults;
export function safeHomeLink(value: string) {
  if (/^[\x00-\x20]|[\x00-\x1f\\]/.test(value)) return false;
  if (/^#[a-z][a-z0-9-]*$/i.test(value)) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const u = new URL(value);
    return (
      !u.username &&
      !u.password &&
      (u.protocol === "https:" ||
        (u.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)))
    );
  } catch {
    return false;
  }
}
export function parseHome(input: unknown): HomeContent {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid homepage content");
  const data = input as Record<string, unknown>;
  for (const [key, def] of Object.entries(defaults)) {
    const value = data[key];
    if (typeof def === "string") {
      if (typeof value !== "string" || value.length > 10000)
        throw new Error(`Invalid homepage field: ${key}`);
      if (key.endsWith("Url") && !safeHomeLink(value))
        throw new Error(`Invalid link: ${key}`);
    } else if (typeof def === "number") {
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 0
      )
        throw new Error(`Invalid ${key}`);
    } else if (Array.isArray(def)) {
      if (!Array.isArray(value) || value.length > 30)
        throw new Error(`Invalid homepage list: ${key}`);
      if (key === "featuredProjects") {
        if (
          new Set(value).size !== value.length ||
          !value.every(
            (v) =>
              typeof v === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v),
          )
        )
          throw new Error("Invalid selected cases");
      } else
        for (const row of value) {
          if (
            !row ||
            typeof row !== "object" ||
            !Object.keys(def[0]).every(
              (k) => typeof row[k] === "string" && row[k].length <= 10000,
            )
          )
            throw new Error(`Invalid ${key} row`);
          if (key === "socials" && !safeHomeLink(row.url))
            throw new Error("Invalid social link");
        }
    }
  }
  if (
    data.contactEmail &&
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.contactEmail as string)
  )
    throw new Error("Invalid contact email");
  return Object.fromEntries(
    Object.keys(defaults).map((k) => [k, data[k]]),
  ) as HomeContent;
}
export async function getHome(): Promise<HomeContent> {
  if (!process.env.WORDPRESS_URL) return defaultHome;
  const response = await fetch(
    new URL("/wp-json/sviat/v1/home", process.env.WORDPRESS_URL),
    { signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok)
    throw new Error(`WordPress homepage returned ${response.status}`);
  return parseHome(await response.json());
}
