---
bonding_curve: user
---

# Update Rust pins and TypeScript imports

## User impact

If your program pins Pina to `=0.26.0`, update that pin to `=0.26.1` when you upgrade the Rust or CPI client. A `"0.26"` requirement already allows this version.

If you imported helpers such as `getPinaPodBoundedStringDecoder` directly from `pinaPodCodecs.ts`, switch to `getLaunchDecoder()` for launch accounts. The account bytes and instruction formats are unchanged.
