// Five isolated pops from the owner's supplied bubble-wrap recording.
// Mono 44.1kHz PCM WAV; trimmed attacks/tails and balanced transient volume.
// Source onsets: 0.0734, 1.3735, 2.5357, 3.3799, 4.4178 seconds.
const base = "https://storage.longbinarycity.com/api/v1/2e1aa5fd-ce6b-4e1b-8665-43e27822a71b/project-files/aaf7cf17";
export const BUBBLE_POP_SAMPLES = [
  `${base}/bubble-pop-01-1.wav`,
  `${base}/bubble-pop-02.wav`,
  `${base}/bubble-pop-03.wav`,
  `${base}/bubble-pop-04.wav`,
  `${base}/bubble-pop-05.wav`,
] as const;
