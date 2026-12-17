# The Last Door · English dialogue

These original campaign lines use synthetic voices rendered locally with [Kokoro v1.0](https://huggingface.co/hexgrad/Kokoro-82M) and the [ONNX model and voices](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). The game ships the rendered mono 24 kHz MP3s. Playback has no speech service dependency.

| Character | Voice blend | First voice share |
| --- | --- | --- |
| Fen | bm_george + am_fenrir | 62% |
| Rill | bf_emma + af_heart | 72% |
| Bess | af_heart + af_bella | 71% |
| Pell | bm_daniel + bm_george | 83% |
| Vesper | af_nicole + af_kore | 51% |
| Nix | bm_fable + bm_lewis | 62% |
| Watch captain and Gaoler | bm_lewis + am_onyx | 50% |
| Guard | am_michael + am_liam | 72% |
| Narrator | bf_isabella + bf_lily | 71% |

The captain and the Gaoler are one person. Rill reads her own letter. The bells and the voice inside the stone use Fen’s voice with delayed reflections. The final voice doubles Fen at a lower pitch. The final line begins after the three knocks.

For a changed line, pass the shot or battle beat to `takeURL(takeId(beat))` in [spoken.js](../../../src/crown/spoken.js). The speaker and subtitle determine the filename. Four sound-only shots use the knock instrument. The fifth uses the [Magpie soundtrack](../../crown/motion/README.md) for the mast breaking. Keep battle takes within the four-second caption window. The film extends the hold for longer takes. Run `node --test tests/crown-voices.test.mjs` and the campaign browser test after recording.
