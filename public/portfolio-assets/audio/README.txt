Optional real foley audio drop-in folder for Love Exposure (Hybrid Mix).

By default, all portfolio sounds are synthesized cleanly with zero latency via the Web Audio API:
- hover:     CRT Static Brush (40ms soft high-band analog hiss)
- click:     VHS Tape Splice (deep analog thunk + subtle hiss)
- toggleOn:  CRT Tube Power On (warm swell)
- toggleOff: CRT Tube Power Off (degauss drop)
- heartbeat: Deep Cinema Sub (64 BPM lub-dub loop)

To override any slot with a real recorded foley clip (.mp3, .ogg, or .wav):
1. Place the audio file in this folder (e.g., click-vhs.mp3, heartbeat.mp3).
2. Map the slot in manifest.json, for example:
   {
     "click": "click-vhs.mp3",
     "heartbeat": "heartbeat.mp3"
   }

Unlisted or unreadable slots automatically fall back to procedural Web Audio synthesis.
