---
bonding_curve: breaking
---

# Update Pina to 0.26.1 and remove unused TypeScript codecs

Pin `pina` and the Surfpool harness's `pina_test` to `=0.26.1`. The development shell now uses the matching Pina CLI for client generation. The program's account layouts and instruction formats are unchanged.

The generated TypeScript client no longer exports unused helpers such as `getPinaPodBoundedStringEncoder` and `getPinaPodBoundedStringDecoder` from `pinaPodCodecs.ts`. Use `getLaunchDecoder()` to decode launch accounts. For standalone strings, use a codec that preserves the original UTF-8 byte limit and rejects strings that do not round-trip through UTF-8, including strings with lone surrogates.
