import {sceneSvg} from "./vector-editor";
import {vectorScene} from "./play-vector-scene";
import type {PlaygroundSnapshot} from "./play-vector-scene";
import type {outlineLetters} from "../server/outline-data";
export * from "./play-vector-scene";
export function outlineSvg(snapshot: PlaygroundSnapshot, outlines: ReturnType<typeof outlineLetters>, title: string): string {
  return sceneSvg(vectorScene(snapshot, outlines), title);
}
