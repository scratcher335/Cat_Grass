# Cat Grass with Purr

![Cat Grass screenshot](https://github.com/user-attachments/assets/8e74494d-c97b-463f-9ee1-864f7c6203a9)

**A German language model and an image model that run entirely in TurboWarp.**

## Download

Get `CatGrass.sb3` from the [v1.3b release](https://github.com/scratcher335/Cat_Grass/releases/tag/v1.3b).

## Quick Start

1. Open [TurboWarp](https://turbowarp.org/editor) or the [TurboWarp Desktop app](https://desktop.turbowarp.org/).
2. Load `CatGrass.sb3` (File → Load from your computer).
3. When asked about the custom extension, allow it to run **without sandbox**.
4. Click the green flag and type your prompt in German.

## Commands

| Command | What it does | Example |
|---|---|---|
| (just text) | Chat with Purr | `Hallo, wie geht es dir?` |
| `rechne:` | Calculator | `rechne: 3 + 4 * 2` |
| `bild:` | Generates a 32x32 image | `bild: Katze` |

An English translation can be selected in the dropdown.

## What's Inside

- **Purr** – German small language model, about 10M parameters
- **Purrception** – diffusion model for images, about 10M parameters
- **Custom extension** – bundled inside the project file

## Requirements

- TurboWarp (normal Scratch will not work)
- About 1 GB RAM in TurboWarp Desktop

## A Note on Security

The bundled extension runs unsandboxed, which gives it far more access than a normal Scratch project. Only allow this for files you downloaded from this repository.

## License

[Apache License 2.0](LICENSE)
