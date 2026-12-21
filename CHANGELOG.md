# Changelog — ABDRD70

## [0.1.0] - 2026-12-21
### Added
- **DSP Engine (`d70_synth`)**: Promoted `D70FactoryPresets.gen.h` (128 Super LA + DLM + ROM patches mapped to `roland_d70_v110`) and `configureAsD70()` into `ABDShared::StructuredRompler` with `altStartOffset` / `loopTuneCents` (DLM) and `RolandTvfZdf` multimode filter.
- **Native PluginWrapper (`0% JUCE`)**: Built `ABDRD70.clap`, `ABDRD70.vst3`, `ABDRD70.dll` (VST2), and `ABDRD70.exe` (Standalone `1024x768`) with `Dac32kStage`, `DspRolandJvChorus`, `DspRolandJvReverb`, lock-free `SpscQueue<UiCommand, 256>`, and `DiagnosticSignalProbe`.
- **WASM / WebUI**: Built standalone `abdrd70_dsp.wasm`, `d70Worklet.js`, `d70Bridge.js`, `.abd-boot-splash` (`roland-d70.webp`), `MultiBusFxRackModal`, `openHardwareMidiModal` (`roland_d70.json`), `MidiMonitorModal`, `createD70EnginePanel`, and themes `d70` / `d70-light`.
- **Disk-First Factory Banks**: Seeded `WORKING FOLDER/ABDSynths/ABDRD70/Banks/Factory/` with `Roland_D70_V110.abdbank` (523 waves, 582 tones), `Roland_D_70_L_A_Drums.abdbank`, and `_covers/`.
- **Zero-Leakage ABDMCX0X Integration**: Registered `d70_synth` (`kD70TypeIndex = 25`) in `McxEngineRegistry`, isolated `roland_d70_v110` out of `Structured Rompler`.
