# Cat Grass with Purr

![Cat Grass screenshot](https://github.com/user-attachments/assets/8e74494d-c97b-463f-9ee1-864f7c6203a9)

**A German language model, an image model and a music model that run entirely in TurboWarp.**

No server, no API, no internet connection needed for the models: all the math happens in Scratch blocks.

## Download

Get `CatGrass.sb3` from the [v1.4 release](https://github.com/scratcher335/Cat_Grass/releases/tag/v1.4).

## Quick Start

1. Open [TurboWarp](https://turbowarp.org/editor) or the [TurboWarp Desktop app](https://desktop.turbowarp.org/).
2. Load `CatGrass.sb3` (File → Load from your computer).
3. When asked about the custom extension, allow it to run **without sandbox**.
4. Click the green flag and type your prompt in German.

## What you can do

| You want | Type something like |
|---|---|
| Chat | `Hallo, wie geht es dir?` |
| Calculate | `rechne: 3 + 4 * 2` |
| A 32x32 image | `mal mir eine rote Katze` |
| A new song | `mach mir einen Song` |
| Stop the music | `Musik aus` |

An English translation can be selected in the dropdown.

## Music player

Every song is newly composed. The player supports play, pause, seeking, repeat and starting a new song. Songs can be downloaded as `.mid` files.

## What's inside

| Model | Job | Size |
|---|---|---|
| **Purr** | German small language model | about 10M parameters |
| **Purrception** | diffusion model for images | about 10M parameters |
| **Purrcussion** | composes liquid drum & bass | about 0.8M parameters |

The project file also bundles the custom extension **Cat Grass Tools** (clipboard, PNG and MIDI export).

## Limitations

Purr is a very small model. It often makes things up and states them confidently. Since 1.4 it is trained to say when it doesn't know something, but this does not always work. Don't rely on its answers.

## Requirements

- TurboWarp (normal Scratch will not work)
- About 1 GB RAM in TurboWarp Desktop

## A note on security

The bundled extension runs unsandboxed, which gives it far more access than a normal Scratch project. Only allow this for files you downloaded from this repository.

## Credits

- Pretraining text: [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2)
- Chat training data: [OASST-DE](https://huggingface.co/datasets/OpenAssistant/oasst_de) and [alpaca-gpt4-deutsch](https://huggingface.co/datasets/FreedomIntelligence/alpaca-gpt4-deutsch)
- Image training data: includes [Noto Emoji](https://github.com/googlefonts/noto-emoji) (Apache 2.0)
- Purrcussion is trained on songs from a self-written rule-based generator
- Developed with help from Claude

## License

The project is released under the [Apache License 2.0](LICENSE). Training data from third parties remains under its own terms. In particular, `alpaca-gpt4-deutsch` is derived from Alpaca-style GPT-4 outputs, whose original release is limited to non-commercial use. Check this before using Purr commercially.
