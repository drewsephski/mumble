<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/www/public/github-readme-header-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="apps/www/public/github-readme-header-light.png">
  <img alt="Mumble it. It comes out typed. Free, open source dictation for macOS and Windows" src="apps/www/public/github-readme-header-light.png">
</picture>
</div>

<h3 align="center">Like Wispr Flow, but it's yours.</h3>

<p align="center">
  Hold a key, say the thing, let go. Your words land at the cursor, in any app.<br>
  No subscription. No word limit. Works with the Wi-Fi off.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS%20%7C%20Windows-17140F?style=flat-square" alt="macOS and Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FFC531?style=flat-square" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/works-offline-E43D26?style=flat-square" alt="Works offline">
</p>

<p align="center">
  <a href="#get-it-running"><b>Get it running</b></a> ·
  <a href="#mumble-vs-wispr-flow">Mumble vs. Wispr Flow</a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="#pick-your-engine">Models</a> ·
  <a href="#hack-on-it">Hack on it</a>
</p>

<br>

<p align="center">
  <img src="apps/www/public/marketing/illustration-desk.png" alt="Someone slumped over their desk, eyes closed, talking to their laptop" width="620">
</p>

## Typing is the slow part

You already know what you want to say. Mumble skips the bit where your fingers
catch up.

Hold <kbd>fn</kbd> on a Mac, or <kbd>Ctrl</kbd>+<kbd>Win</kbd> on Windows, and
talk. Let go, and it's typed into your email, your editor, your chat or your
terminal. It can all happen on your own computer, with nothing sent anywhere.

## Mumble vs. Wispr Flow

Wispr Flow is a good product. It's also a subscription that sends your voice to
someone else's servers. If you'd rather own the thing, here's how they compare:

|                              | **Mumble**                                        | **Wispr Flow**                                             |
| ---------------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| **Price**                    | Free                                              | Free with a weekly limit, or $15 a month ($12 paid yearly) |
| **Word limit**               | None                                              | Weekly on Free, none on Pro                                |
| **Works offline**            | ✅ Yes, with a local model                        | ❌ Needs an internet connection                            |
| **Where your voice goes**    | Nowhere with a local model, or a cloud you choose | Always transcribed in their cloud                          |
| **Account**                  | Not needed                                        | Required                                                   |
| **Choose your speech model** | ✅ Seven local, plus two through OpenRouter       | ❌ Theirs                                                  |
| **Choose your cleanup AI**   | ✅ Local, Ollama, LM Studio, OpenRouter           | ❌ Theirs                                                  |
| **Source code**              | ✅ Open, MIT                                      | ❌ Closed                                                  |
| **iPhone and Android**       | ❌ Not yet                                        | ✅ Yes                                                     |
| **Meeting notetaker**        | ❌ No                                             | ✅ Yes                                                     |
| **Team admin, SSO, SOC 2**   | ❌ No                                             | ✅ Yes                                                     |

_Checked on 9 December 2026 against Wispr Flow's [pricing](https://wisprflow.ai/pricing), [help center](https://docs.wisprflow.ai/articles/2772472373-what-is-flow) and [data controls](https://wisprflow.ai/data-controls) pages. Cloud models in Mumble are billed by OpenRouter to your own key._

**The short version:** need it on your phone or across a company? Get Wispr
Flow. Want fast, private dictation on your computer, without another monthly
bill? You're in the right place.

## What it does

<img align="right" src="apps/www/public/marketing/illustration-whisper.png" alt="Someone whispering behind a raised hand" width="250">

**Dictates anywhere.** Hold to talk, or tap once to go hands-free. If there's a
cursor, it works.

**Cleans up after you.** Connect a language model and Mumble tidies the ums,
the punctuation and the paragraphs. It looks at the app you're in, so an email
reads like an email and a chat reads like a chat.

**Writes it for you.** Hold the Draft key and say _"tell Sarah the timeline
slipped a week."_ You get the whole message, ready to approve. Select some text
first, and Draft rewrites that instead.

**Knows your words.** Add names, jargon and that one colleague's surname.
Paste in a whole list at once, or set automatic replacements.

**Hears a whisper.** Open office, sleeping baby, late train: keep your voice
down.

<br clear="right">

<img align="left" src="apps/www/public/marketing/illustration-walk.png" alt="Someone strolling along with a coffee, talking" width="150">

**Expands snippets.** Say a short trigger and get your meeting link, your
address or your whole sign-off.

**Keeps notes.** Think out loud into a built-in notes window with Markdown.

**Remembers everything, or nothing.** Replay, copy or retry any dictation, paste
the last one with a shortcut, and choose how long history is kept.

**Picks the right mic.** Rank your microphones, and Mumble uses the best one
that's plugged in.

**Speaks your language.** Dictate in up to 99 languages. The app itself comes in
English, German, Spanish, Japanese, Korean and Traditional Chinese.

<br clear="left">

### The keys

|                           | Mac                                         | Windows                                         |
| ------------------------- | ------------------------------------------- | ----------------------------------------------- |
| **Hold to talk**          | <kbd>fn</kbd>                               | <kbd>Ctrl</kbd>+<kbd>Win</kbd>                  |
| **Hands-free on and off** | <kbd>fn</kbd>+<kbd>Space</kbd>              | <kbd>Ctrl</kbd>+<kbd>Win</kbd>+<kbd>Space</kbd> |
| **Draft**                 | <kbd>fn</kbd>+<kbd>Ctrl</kbd>               | <kbd>Ctrl</kbd>+<kbd>Win</kbd>+<kbd>Alt</kbd>   |
| **New note**              | <kbd>Cmd</kbd>+<kbd>Ctrl</kbd>+<kbd>N</kbd> | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>    |

Change any of them in **Settings → Shortcuts**.

## Pick your engine

Setup asks one question: **Local** or **Cloud**? You can switch whenever you
like.

### Local: private and offline

Download a model once and your voice never leaves your computer. Not sure which?
Take **Parakeet v3** for European languages, and **Whisper Large v3 Turbo** for
everything else.

| Model                      | Good for                                 | Languages   | Download |
| -------------------------- | ---------------------------------------- | ----------- | -------- |
| **Parakeet v3**            | Very fast and accurate, with punctuation | 25 European | ~640 MB  |
| **Whisper Large v3 Turbo** | Fast, with high accuracy                 | 99          | ~1.5 GB  |
| Whisper Large v3           | Difficult audio, highest accuracy        | 99          | ~3.1 GB  |
| Whisper Medium             | Very high accuracy                       | 99          | ~1.5 GB  |
| Whisper Small              | High accuracy at a moderate speed        | 99          | ~488 MB  |
| Whisper Base               | A balance of speed and accuracy          | 99          | ~148 MB  |
| Whisper Tiny               | The smallest and fastest                 | 99          | ~78 MB   |

Local models use your GPU, through Metal on Mac and Vulkan on Windows. On a Mac
they need macOS 15 or later.

Want the cleanup to stay local too? Download Gemma 4 E2B (~2.8 GB) in the app,
or connect [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai).

### Cloud: light on your laptop

Paste in an [OpenRouter](https://openrouter.ai) key. Mumble transcribes with
Whisper Large v3 Turbo or MAI Transcribe 2.5, and cleans up with Claude Haiku
5.5 or any other model you pick. You pay OpenRouter for what you use.

**Sharing with friends?** Run your own [Mumble Cloud](apps/cloud) server. People
you invite sign in and dictate on your key, which never leaves the server. You
set a monthly spending limit per person and in total. It doesn't store audio or
transcripts.

## Get it running

There are no ready-made installers yet, so for now you build it yourself. It
takes a few commands and a coffee.

**You need** [Node.js 24](https://nodejs.org/), CMake 3.20 or later, and:

- **Mac:** Xcode or its Command Line Tools (`xcode-select --install`)
- **Windows:** Visual Studio 2022 Build Tools with **Desktop development with
  C++**, the .NET 8 SDK, and ideally Git Bash

```bash
git clone --recurse-submodules https://github.com/drewsephski/mumble.git
cd mumble
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @amical/desktop download-node
pnpm turbo run dev --filter=@amical/desktop
```

Setup walks you through permissions, a model and your first dictation. You don't
need a `.env` file.

<details>
<summary><b>Build a Mac app you can keep in your Dock</b></summary>

<br>

```bash
cd apps/desktop
SKIP_CODESIGNING=true pnpm package:arm64
codesign --force --deep --sign - out/Mumble-darwin-arm64/Mumble.app
```

Then drag `Mumble.app` from `apps/desktop/out/Mumble-darwin-arm64` into
Applications. On an Intel Mac, use `package:x64` and `Mumble-darwin-x64`. The
`codesign` line signs the app for your own Mac, so macOS can remember its
permissions until you build it again.

Use Node 24 for this: newer versions can finish without an error and leave you
with no app.

</details>

<details>
<summary><b>Something not working?</b></summary>

<br>

- **Native code won't build?** You may have cloned without submodules. Run
  `git submodule update --init --recursive`.
- **It won't start?** Quit any other copy of Mumble, or of Amical. Only one can
  run at a time.
- **It's still running after you stopped the terminal?** Quit it from the tray
  or menu bar icon.
- **`whisper.cpp` shows up as modified in Git?** That's expected. Installing
  applies a few patches to it.

</details>

## Telemetry

Mumble sends nothing unless you pick "Share anonymous usage data" during setup,
and you can switch it off again in Settings. A copy you build yourself sends
nothing either way unless you give it a PostHog project (`POSTHOG_API_KEY` and
`POSTHOG_HOST` in `apps/desktop/.env`).

When it's on, Mumble sends usage events (setup steps, which features and models
you use, how long dictations take and whether they worked), error and crash
reports, basic details about your computer, and a device ID. If you report a
transcription from History, the note you write goes with it. Every event is
listed in
[`telemetry-events.ts`](apps/desktop/src/types/telemetry-events.ts).

## Hack on it

| Where                          | What                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| [`apps/desktop`](apps/desktop) | The app: Electron, React, TypeScript, SQLite                                                             |
| [`apps/cloud`](apps/cloud)     | The optional server for sharing one OpenRouter key                                                       |
| [`apps/www`](apps/www)         | The website and docs                                                                                     |
| [`packages`](packages)         | [whisper.cpp](https://github.com/ggml-org/whisper.cpp) and llama.cpp wrappers, plus Swift and C# helpers |

Before you open a pull request:

```bash
pnpm type:check
pnpm test
```

Found a bug or have an idea?
[Open an issue](https://github.com/drewsephski/mumble/issues). You're welcome to
dictate it.

## Standing on shoulders

Mumble is built on [Amical](https://github.com/amicalhq/amical) v1.14.0, the
open source dictation app by Naomi Chopra, Haritabh Singh and its contributors.
Most of the engine is their work, and it's excellent. Mumble adds OpenRouter
speech and cleanup, the Mumble Cloud server, word list import, and a new look.

Thanks also to [Whisper](https://github.com/openai/whisper),
[Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3),
[whisper.cpp](https://github.com/ggml-org/whisper.cpp),
[llama.cpp](https://github.com/ggml-org/llama.cpp) and
[Silero VAD](https://github.com/snakers4/silero-vad).

[MIT licensed](LICENSE). Mumble isn't affiliated with Wispr Flow or Amical.
