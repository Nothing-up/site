// The models that run this site's own interface: one local chat/tool model (Thinking Machines Inkling 2 Mini)
// and one in-browser translator (PLaMo 3 Translate). What they are, why they were chosen and how to run them
// is declared once here: the Models section (/orbitals/masaq/models#ui-models) and Settings both read it.
//
// The chat's own connection is the console's (lib/providers.ts). Translation is fixed to PLaMo 3 Translate, run in the
// visitor's browser by lib/browserTranslator.ts (17 November): there is no server translator and no own-box translation
// option.

export type UiRole = 'chat' | 'translation';

export interface UiModel {
  key: string;
  role: UiRole;
  name: string;
  maker: string;
  size: string;
  licence: string;
  page: string; // the model's card
  gguf: string; // the GGUF build
  ollama: string; // the one line that runs it locally in Ollama
  does: string; // what it does in the app
  why: string; // why we chose it
  caveat?: string; // what to know before running it
  match: RegExp; // the model, by its id
}

export const UI_MODELS: UiModel[] = [
  {
    key: 'inkling-2-mini',
    role: 'chat',
    name: 'Inkling 2 Mini',
    maker: 'Thinking Machines',
    size: '26.4B parameters, 3.4B active (looped mixture of experts)',
    licence: 'Apache 2.0',
    page: 'https://huggingface.co/thinkingmachines/Inkling-2-Mini',
    gguf: 'https://huggingface.co/ggml-org/Inkling-2-Mini-GGUF',
    ollama: 'ollama run inkling-2-mini',
    does: 'Answers in the chat terminal alongside Ned Kelly 7m: reasons before replying and calls all 24 of Thorp’s sealed tools to inspect the fleet, the queue, the Liberty Machine, memory, live web search and the leaderboard.',
    why: 'Only 3.4B of its 26.4B parameters activate per token while its middle layers loop for deeper reasoning, so it fits comfortably on a 32 GB Apple Silicon Mac (~17.5 GB at 4-bit) with native tool calling and a 1M-token window.',
    caveat: 'Needs a recent Ollama or llama.cpp (`llama-server -hf ggml-org/Inkling-2-Mini-GGUF:IQ4_NL --port 8080 --jinja`) with support for the looped Inkling 2 architecture.',
    match: /inkling/i,
  },
  {
    key: 'plamo-3-translate',
    role: 'translation',
    name: 'PLaMo 3 Translate 0.8B',
    maker: 'Preferred Networks',
    size: '0.8B parameters, 547 MB at Q4_K_M',
    licence: 'PLaMo Community Licence',
    page: 'https://huggingface.co/pfnet/plamo-3-translate-0.8b',
    gguf: 'https://huggingface.co/pfnet/plamo-3-translate-0.8b-GGUF',
    ollama: 'ollama pull hf.co/pfnet/plamo-3-translate-0.8b-GGUF:Q4_K_M',
    does: 'Puts the whole site into the language you choose, in this browser, a sentence at a time as it reaches the screen. The English stays the record underneath; choosing English puts every word back.',
    why: 'It is small enough to run in a page, it names all 43 of the site’s languages, and its glossary holds the site’s names: each language’s signed name for the site itself, the others unchanged. The site is locked to it for now.',
    caveat: 'It needs a browser with WebGPU and downloads 547 MB once. The site offers only the languages it names.',
    match: /plamo/i,
  },
];

export const uiModel = (role: UiRole): UiModel => UI_MODELS.find((m) => m.role === role)!;
export const MODELS_SECTION = '/orbitals/masaq/models#ui-models';

/** Open the chat terminal on its connect page (the console listens: ChatConsole's `thorp:chat`). */
export const openChatConnect = (): void => { window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { connect: true } })); };
