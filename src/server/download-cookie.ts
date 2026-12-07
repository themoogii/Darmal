import {createHash, randomBytes} from "node:crypto";
import {getCookie, setCookie, getRequestHeader, getRequestUrl} from "@tanstack/react-start/server";

const COOKIE = "darmal-download";
export function downloadBrowser(create = false): string | null {
  let token = getCookie(COOKIE);
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    if (!create) return null;
    token = randomBytes(32).toString("base64url");
    const secure = (getRequestHeader("x-forwarded-proto") ?? getRequestUrl().protocol.replace(":", "")) === "https";
    setCookie(COOKIE, token, {path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 86_400});
  }
  return createHash("sha256").update(token).digest("hex");
}
