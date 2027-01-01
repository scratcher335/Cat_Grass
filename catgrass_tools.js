// Cat Grass Tools - TurboWarp extension
// Blocks: clipboard (copy, read, paste into list), save a list as PNG, download the Purrcussion song as .mid.
// Load: TurboWarp > Extensions > Custom Extension > File, tick "Run extension without sandbox".
(function (Scratch) {
  "use strict";

  if (!Scratch.extensions.unsandboxed) {
    throw new Error("Cat Grass Tools must run unsandboxed (clipboard and download need it).");
  }

  const vm = Scratch.vm;

  // Finds a list by name: sprite-local lists first, then stage (global) lists.
  function findList(name, util) {
    name = Scratch.Cast.toString(name);
    let list = null;
    if (util && util.target && util.target.lookupVariableByNameAndType) {
      list = util.target.lookupVariableByNameAndType(name, "list");
    }
    if (!list) {
      const stage = vm.runtime.getTargetForStage();
      if (stage) list = stage.lookupVariableByNameAndType(name, "list");
    }
    return list;
  }

  async function writeClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // Fallback for browsers that refuse the async clipboard API.
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch (e2) {
        return false;
      }
    }
  }

  async function readClipboard() {
    try {
      return await navigator.clipboard.readText();
    } catch (e) {
      return null; // permission refused or page not focused
    }
  }

  function clamp255(v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return 0;
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  const TPB = 480; // MIDI ticks per beat
  const FIRST_PITCHED = 8; // Purrcussion voices 1..7 are drums, 8..15 play notes
  // Scratch drum number -> General MIDI percussion key
  const DRUMS = [38, 36, 37, 49, 46, 42, 54, 39, 75, 76, 56, 81, 60, 64, 69, 73, 58, 79];
  // Scratch instrument number -> General MIDI program (counted from 0)
  const PROGRAMS = [0, 4, 19, 24, 27, 33, 45, 42, 57, 71, 65, 73, 75, 70, 52, 11, 10, 114, 12, 80, 89];

  const varint = (n) => {
    const out = [n & 127];
    while ((n >>= 7)) out.unshift((n & 127) | 128);
    return out;
  };

  function chunk(events) {
    events.sort((a, b) => a.tick - b.tick || a.order - b.order);
    const data = [];
    let last = 0;
    for (const e of events) {
      data.push(...varint(e.tick - last), ...e.bytes);
      last = e.tick;
    }
    data.push(0, 0xff, 0x2f, 0);
    const n = data.length;
    return [0x4d, 0x54, 0x72, 0x6b, (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].concat(data);
  }

  function readSong() {
    for (const target of vm.runtime.targets) {
      if (!target.isOriginal) continue;
      const all = Object.values(target.variables);
      const get = (name) => {
        const v = all.find((x) => x.name === "pc " + name);
        return v ? v.value : undefined;
      };
      const voice = get("evVoice");
      if (voice && voice.length) {
        return {
          voice, time: get("evTime"), value: get("evVal"), dur: get("evDur"), volume: get("VOL"),
          bpm: Number(get("bpm")), lead: Number(get("lead")), keys: Number(get("keys")),
        };
      }
    }
    return null;
  }

  function buildMidi(song) {
    const program = (i) => PROGRAMS[i - 1] || 0;
    // name, channel, program, first voice, last voice
    const parts = [
      ["drums", 9, null, 1, 7],
      ["bass", 0, program(6), 8, 8],
      ["keys", 1, program(song.keys), 9, 11],
      ["melody", 2, program(song.lead), 12, 12],
      ["pad", 3, program(21), 13, 15],
    ];
    const events = song.voice.map((v, i) => ({
      voice: Number(v), time: Number(song.time[i]), value: Number(song.value[i]), dur: Number(song.dur[i]),
    }));
    // like the player: a note ends before the next note of the same voice starts
    const next = {};
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      if (e.voice >= FIRST_PITCHED && next[e.voice] > e.time) e.dur = Math.min(e.dur, (next[e.voice] - e.time) * 0.95);
      next[e.voice] = e.time;
    }
    const usPerBeat = Math.round(60000000 / song.bpm);
    const tracks = [chunk([{ tick: 0, order: 0, bytes: [0xff, 0x51, 3, (usPerBeat >> 16) & 255, (usPerBeat >> 8) & 255, usPerBeat & 255] }])];
    for (const [name, ch, prog, from, to] of parts) {
      const out = [{ tick: 0, order: 0, bytes: [0xff, 0x03, name.length, ...Array.from(name, (c) => c.charCodeAt(0))] }];
      if (prog !== null) out.push({ tick: 0, order: 0, bytes: [0xc0 | ch, prog] });
      for (const e of events) {
        if (e.voice < from || e.voice > to) continue;
        const drum = ch === 9;
        const key = drum ? DRUMS[e.value - 1] || 38 : Math.max(0, Math.min(127, Math.round(e.value)));
        const vol = song.volume ? Number(song.volume[e.voice - 1]) : 100;
        const velocity = Math.max(1, Math.min(127, Math.round(vol * 1.1)));
        const on = Math.round(e.time * TPB);
        const len = Math.max(1, Math.round((drum ? 0.25 : e.dur) * TPB));
        out.push({ tick: on, order: 2, bytes: [0x90 | ch, key, velocity] });
        out.push({ tick: on + len, order: 1, bytes: [0x80 | ch, key, 0] });
      }
      tracks.push(chunk(out));
    }
    const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, TPB >> 8, TPB & 255];
    return new Uint8Array(head.concat(...tracks));
  }

  class CatGrassTools {
    constructor() {
      this.errorText = "";
    }

    getInfo() {
      return {
        id: "catgrasstools",
        name: "Cat Grass Tools",
        color1: "#8a8a6a",
        blocks: [
          {
            opcode: "copyText",
            blockType: Scratch.BlockType.COMMAND,
            text: "copy [TEXT] to clipboard",
            arguments: {
              TEXT: { type: Scratch.ArgumentType.STRING, defaultValue: "hello" },
            },
          },
          {
            opcode: "copyList",
            blockType: Scratch.BlockType.COMMAND,
            text: "copy list [LIST] to clipboard, items separated by [SEP]",
            arguments: {
              LIST: { type: Scratch.ArgumentType.STRING, defaultValue: "zeug" },
              SEP: { type: Scratch.ArgumentType.STRING, menu: "separators", defaultValue: "new line" },
            },
          },
          {
            opcode: "pasteText",
            blockType: Scratch.BlockType.REPORTER,
            text: "clipboard",
          },
          {
            opcode: "pasteIntoList",
            blockType: Scratch.BlockType.COMMAND,
            text: "paste clipboard into list [LIST], split at [SEP]",
            arguments: {
              LIST: { type: Scratch.ArgumentType.STRING, defaultValue: "zeug" },
              SEP: { type: Scratch.ArgumentType.STRING, menu: "separators", defaultValue: "new line" },
            },
          },
          "---",
          {
            opcode: "saveListAsPng",
            blockType: Scratch.BlockType.COMMAND,
            text: "save list [LIST] as PNG [NAME] values [RANGE] scale [SCALE]",
            arguments: {
              LIST: { type: Scratch.ArgumentType.STRING, defaultValue: "img" },
              NAME: { type: Scratch.ArgumentType.STRING, defaultValue: "image" },
              RANGE: { type: Scratch.ArgumentType.STRING, menu: "ranges", defaultValue: "0 to 2" },
              SCALE: { type: Scratch.ArgumentType.NUMBER, defaultValue: 8 },
            },
          },
          {
            opcode: "downloadMidi",
            blockType: Scratch.BlockType.COMMAND,
            text: "download song as [NAME] .mid",
            arguments: { NAME: { type: Scratch.ArgumentType.STRING, defaultValue: "purrcussion" } },
          },
          {
            opcode: "lastError",
            blockType: Scratch.BlockType.REPORTER,
            text: "last error",
          },
        ],
        menus: {
          ranges: {
            acceptReporters: true,
            items: ["0 to 2", "-1 to 1", "0 to 1", "0 to 255"],
          },
          separators: {
            acceptReporters: true,
            items: ["new line", "space", "comma", "nothing"],
          },
        },
      };
    }

    async copyText(args) {
      const ok = await writeClipboard(Scratch.Cast.toString(args.TEXT));
      this.errorText = ok ? "" : "clipboard not allowed";
    }

    async copyList(args, util) {
      const list = findList(args.LIST, util);
      if (!list) {
        this.errorText = 'list "' + args.LIST + '" not found';
        return;
      }
      const sepName = Scratch.Cast.toString(args.SEP);
      const sep = sepName === "space" ? " " : sepName === "comma" ? "," : sepName === "nothing" ? "" : "\n";
      const ok = await writeClipboard(list.value.join(sep));
      this.errorText = ok ? "" : "clipboard not allowed";
    }

    async pasteText() {
      const text = await readClipboard();
      if (text === null) {
        this.errorText = "clipboard read not allowed (click the stage first and allow it)";
        return "";
      }
      this.errorText = "";
      return text;
    }

    async pasteIntoList(args, util) {
      const list = findList(args.LIST, util);
      if (!list) {
        this.errorText = 'list "' + args.LIST + '" not found';
        return;
      }
      const text = await readClipboard();
      if (text === null) {
        this.errorText = "clipboard read not allowed (click the stage first and allow it)";
        return;
      }
      const sepName = Scratch.Cast.toString(args.SEP);
      const sep = sepName === "space" ? " " : sepName === "comma" ? "," : sepName === "nothing" ? "" : /\r?\n/;
      let items = text.split(sep);
      if (sepName === "new line" && items.length && items[items.length - 1] === "") items.pop(); // trailing line break
      list.value = items;
      this.errorText = "";
    }

    // List: one number per colour channel, row by row, square image.
    //   n items = RGB (n/3 pixels), RGBA (n/4) or gray (n); size is worked out from the length.
    async saveListAsPng(args, util) {
      this.errorText = "";
      const list = findList(args.LIST, util);
      if (!list) {
        this.errorText = 'list "' + args.LIST + '" not found';
        return;
      }
      const scale = Math.max(1, Math.min(64, Math.floor(Number(args.SCALE)) || 1));
      const values = list.value;
      let channels = 0, w = 0;
      for (const c of [3, 4, 1]) {
        const side = Math.sqrt(values.length / c);
        if (values.length > 0 && Number.isInteger(side)) { channels = c; w = side; break; }
      }
      if (!channels) {
        this.errorText = "list has " + values.length + " items, that is not a square image (e.g. 3072 = 32x32 RGB)";
        return;
      }
      const h = w;
      const n = w * h;
      const rangeName = Scratch.Cast.toString(args.RANGE);
      const lo = rangeName === "-1 to 1" ? -1 : 0;
      const hi = rangeName === "0 to 1" ? 1 : rangeName === "0 to 255" ? 255 : rangeName === "0 to 2" ? 2 : 1;
      const toByte = (v) => clamp255(((Number(v) - lo) / (hi - lo)) * 255);

      const img = new ImageData(w, h);
      for (let p = 0; p < n; p++) {
        const o = p * 4;
        if (channels === 1) {
          const g = toByte(values[p]);
          img.data[o] = g; img.data[o + 1] = g; img.data[o + 2] = g; img.data[o + 3] = 255;
        } else {
          const s = p * channels;
          img.data[o] = toByte(values[s]);
          img.data[o + 1] = toByte(values[s + 1]);
          img.data[o + 2] = toByte(values[s + 2]);
          img.data[o + 3] = channels === 4 ? toByte(values[s + 3]) : 255;
        }
      }

      const small = document.createElement("canvas");
      small.width = w;
      small.height = h;
      small.getContext("2d").putImageData(img, 0, 0);

      const big = document.createElement("canvas");
      big.width = w * scale;
      big.height = h * scale;
      const ctx = big.getContext("2d");
      ctx.imageSmoothingEnabled = false; // hard pixel edges
      ctx.drawImage(small, 0, 0, w * scale, h * scale);

      const blob = await new Promise((resolve) => big.toBlob(resolve, "image/png"));
      if (!blob) {
        this.errorText = "could not create PNG";
        return;
      }
      let name = Scratch.Cast.toString(args.NAME).replace(/[\\/:*?"<>|]/g, "_").trim() || "image";
      if (!/\.png$/i.test(name)) name += ".png";
      saveBlob(blob, name);
    }

    downloadMidi(args) {
      const song = readSong();
      if (!song || !(song.bpm > 0)) {
        this.errorText = "no song yet";
        return;
      }
      this.errorText = "";
      let name = Scratch.Cast.toString(args.NAME).replace(/[\\/:*?"<>|]/g, "_").trim() || "purrcussion";
      if (!/\.midi?$/i.test(name)) name += ".mid";
      saveBlob(new Blob([buildMidi(song)], { type: "audio/midi" }), name);
    }

    lastError() {
      return this.errorText;
    }
  }

  Scratch.extensions.register(new CatGrassTools());
})(Scratch);
