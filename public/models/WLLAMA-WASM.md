# The patched wllama wasm

`wllama-3.13.0.wasm` is `@wllama/wllama@3.13.0`'s own wasm (the exact build its `wasm-from-cdn.js`
loads from jsdelivr), changed in **one byte**. The upstream file's SHA-256 is
`79ac5be917b71d50571a4f584436a9f6baf6b6e57719d094ed8bd950e9a65780`; the patched file's is
`3096656b0cb6d98281c8135b4a099cd735cfd569f503cb2835e664b3c170ec4f`. Only that byte differs.

**The patch.** wllama's glue returns every reply as JSON. `wllama_context::action_get_result`
serialises the completion text through llama.cpp's `common_json::dump`, which calls
`basic_json::dump(obj, indent, indent_char, error_handler_t::strict)` — the strict handler is a
constant in `common_json::dump`. PLaMo 3 Translate spells rare scripts (Burmese and friends) with
byte-fallback tokens, so a translation can end with the raw bytes of an unfinished multi-byte
character; the strict dump then throws
`[json.exception.type_error.316] incomplete UTF-8 string; last byte: 0x80`, the glue's catch
returns before writing the reply length, and the worker reads wllama's own `GLUE` request magic
(`0x45554C47` = 1163217991) where the length belongs — the "Invalid typed array length:
1163217991" a reader sees. llama.cpp fixed this class of crash the same way (ggerganov/llama.cpp
#9210: dump with the replacement handler); wllama 3.13.0 (its latest) has not, so the site
carries the fix.

`common_json::dump` (func index 360) is the only dump on the completion path that passes
`error_handler_t::strict` (0); its `i32.const 0` is now `i32.const 1`
(`error_handler_t::replace`), so a bad byte is written as U+FFFD instead of throwing, and
`lib/translatorText.ts` `tidy()` strips a replacement character off the trimmed edges of a
translation. The version string wllama checks against its own build is untouched.

`lib/browserTranslator.ts` loads this file from the site's own origin instead of the jsdelivr
CDN; the model itself still comes from Hugging Face and keeps its OPFS cache key. wllama is MIT
(`frontend/node_modules/@wllama/wllama/LICENCE`); the wasm also carries llama.cpp, MIT.
Upstream: https://github.com/ngxson/wllama (the strict dump is still on master as of
15 November 2026).

Fixed and verified with a live Burmese pass on 17 November 2026 (see HANDOVER.md).
