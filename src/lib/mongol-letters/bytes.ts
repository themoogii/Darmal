/** Big-endian byte writing for font tables. */
export class Bytes {
  private data: number[] = [];
  get length() {return this.data.length;}
  u8(...values: number[]) {for (const v of values) this.data.push(v & 255);return this;}
  u16(...values: number[]) {for (const v of values) this.data.push(v >> 8 & 255, v & 255);return this;}
  u32(...values: number[]) {for (const v of values) this.data.push(v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255);return this;}
  add(bytes: Uint8Array) {for (const b of bytes) this.data.push(b);return this;}
  text(value: string) {for (const c of value) this.data.push(c.charCodeAt(0) & 255);return this;}
  pad(size: number) {while (this.data.length % size) this.data.push(0);return this;}
  done() {return Uint8Array.from(this.data);}
}
export const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
export function join(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {out.set(part, at);at += part.length;}
  return out;
}
