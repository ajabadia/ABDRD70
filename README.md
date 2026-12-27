# ABDRD70 — Roland D-70 Super LA Synthesizer

> Sintetizador virtual C++20 (`0 % JUCE`, `PluginWrapper` + `WASM` + `UnitKit v2`) basado en el **Roland D-70 Super LA** (RS-PCM/LDPCM + DLM *Differential Loop Modulation* + TVF multimodo LPF/BPF/HPF + Chorus/Reverb + DAC 32 kHz).

## Características
- **Motor `d70_synth` (`ABDShared::StructuredRompler::configureAsD70`):** 128 presets de fábrica (32 capas Super LA + DLM y 96 tonos ROM reales de `Roland_D70_V110.abdbank` con 523 ondas PCM reales).
- **DLM & TVF:** control de `p1.altStart`, `p1.loopTune` y `p1.filterMode` (LPF/HPF/BPF/OFF) con resonancia y envolventes 4T4L.
- **Cadena FX Canónica:** `Dac32kStage` (32 kHz + LPF 14.2 kHz), `DspRolandJvChorus` y `DspRolandJvReverb` con `MultiBusFxRackModal`.
- **Dual-Host Zero-Fork:** Standalone (`1024x768`), `CLAP`, `VST3`, `VST2`, `WASM` (`localhost:5365`) e integrado en `ABDMCX0X` (`kD70TypeIndex = 23`).

## Build
```bat
build.bat
```

## Paso 0 — SDKs y Bancos (`WORKING FOLDER`)

1. En un clon limpio de `ABDShared`, poblar los 7 SDKs fijados:
   ```bash
   node ../ABDShared/Scripts/ci/bootstrap_ci_workspace.mjs --skip-workspace
   ```
2. Hidratar bancos en `WORKING FOLDER`:
   ```bash
   node ../ABDShared/Scripts/abd-tools.mjs banks:hydrate --product abdrd70
   ```
