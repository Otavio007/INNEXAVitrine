import { timingSafeEqual } from "node:crypto";
export function cronAuthorized(request: Request, secret: string | undefined) {
  if (!secret || secret.length < 32) return false;
  const encoder = new TextEncoder();
  const actual = encoder.encode(request.headers.get("authorization") ?? "");
  const expected = encoder.encode("Bearer " + secret);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
