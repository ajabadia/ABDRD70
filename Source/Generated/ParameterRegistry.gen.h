// AUTO-GENERATED FILE — DO NOT EDIT MANUALLY.
// Source schema: roland_d70
#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string_view>

namespace ABDRD70 { namespace Registry {

struct ParamSpec {
    std::uint32_t index;
    const char* id;
    const char* name;
    const char* group;
    float minValue;
    float maxValue;
    float defaultValue;
    int cc;
    int sysexOffset;
    std::uint8_t valueType;
    bool isDiscrete;
};

struct ParamLawEntry {
    float wireMin;
    float wireMax;
    float wireZeroCenter;
    float hostMin;
    float hostMax;
    float hostDefault;
    float domainMin;
    float domainMax;
    float curveP0;
    float curveP1;
    std::int32_t byteOffset;
    std::uint8_t bitShift;
    std::uint8_t bitMask;
    std::uint8_t curveType;
    bool hasWireZeroCenter;
};

inline constexpr std::size_t kParameterCount = 28;

inline constexpr std::array<ParamSpec, kParameterCount> kParameters {{
    { 0u, "level", "Master Level", "Master", 0.0f, 1.5f, 0.88f, 7, 0, 0u, false },
    { 1u, "pan", "Master Pan", "Master", -1.0f, 1.0f, 0.0f, 10, 1, 4u, false },
    { 2u, "p1.level", "P1 Level", "Partials", 0.0f, 1.5f, 0.92f, -1, 2, 0u, false },
    { 3u, "p1.filterMode", "P1 TVF Mode", "Filter", 0.0f, 3.0f, 0.0f, -1, 3, 1u, true },
    { 4u, "p1.cutoffHz", "P1 Cutoff", "Filter", 40.0f, 18000.0f, 16000.0f, 74, 4, 0u, false },
    { 5u, "p1.resonance", "P1 Resonance", "Filter", 0.0f, 0.95f, 0.12f, 71, 5, 0u, false },
    { 6u, "p1.coarse", "P1 Coarse", "Partials", -24.0f, 24.0f, 0.0f, -1, 6, 1u, true },
    { 7u, "p1.fine", "P1 Fine", "Partials", -50.0f, 50.0f, 0.0f, -1, 7, 4u, false },
    { 8u, "p1.altStart", "P1 DLM Start", "Partials", 0.0f, 8192.0f, 0.0f, -1, 8, 1u, true },
    { 9u, "p1.loopTune", "P1 DLM Loop Tune", "Partials", -100.0f, 100.0f, 0.0f, -1, 9, 4u, false },
    { 10u, "p1.ampAttackMs", "P1 Attack", "Envelopes", 0.5f, 4000.0f, 2.0f, -1, 10, 0u, false },
    { 11u, "p1.ampDecayMs", "P1 Decay", "Envelopes", 5.0f, 6000.0f, 120.0f, -1, 11, 0u, false },
    { 12u, "p1.ampSustain", "P1 Sustain", "Envelopes", 0.0f, 1.0f, 0.72f, -1, 12, 0u, false },
    { 13u, "p1.ampReleaseMs", "P1 Release", "Envelopes", 5.0f, 8000.0f, 260.0f, -1, 13, 0u, false },
    { 14u, "p2.enabled", "P2 Active", "Partials", 0.0f, 1.0f, 0.0f, -1, 14, 3u, true },
    { 15u, "p2.level", "P2 Level", "Partials", 0.0f, 1.5f, 0.7f, -1, 15, 0u, false },
    { 16u, "p2.cutoffHz", "P2 Cutoff", "Filter", 40.0f, 18000.0f, 12000.0f, -1, 16, 0u, false },
    { 17u, "lfo1.rate", "LFO Rate", "LFO", 0.1f, 20.0f, 4.5f, -1, 17, 0u, false },
    { 18u, "lfo1.depth", "LFO Depth", "LFO", 0.0f, 1.0f, 0.0f, -1, 18, 0u, false },
    { 19u, "chorus.enabled", "Chorus Power", "Effects", 0.0f, 1.0f, 1.0f, -1, 19, 3u, true },
    { 20u, "chorus.mode", "Chorus Mode", "Effects", 0.0f, 7.0f, 0.0f, -1, 20, 1u, true },
    { 21u, "chorus.rate", "Chorus Rate", "Effects", 0.0f, 1.0f, 0.35f, -1, 21, 0u, false },
    { 22u, "chorus.depth", "Chorus Depth", "Effects", 0.0f, 1.0f, 0.45f, -1, 22, 0u, false },
    { 23u, "chorus.mix", "Chorus Mix", "Effects", 0.0f, 1.0f, 0.25f, 93, 23, 0u, false },
    { 24u, "reverb.enabled", "Reverb Power", "Effects", 0.0f, 1.0f, 1.0f, -1, 24, 3u, true },
    { 25u, "reverb.program", "Reverb Program", "Effects", 0.0f, 7.0f, 2.0f, -1, 25, 1u, true },
    { 26u, "reverb.mix", "Reverb Mix", "Effects", 0.0f, 1.0f, 0.28f, 91, 26, 0u, false },
    { 27u, "dac32k.enabled", "DAC 32 kHz Mode", "Master", 0.0f, 1.0f, 1.0f, -1, 27, 3u, true }
}};

inline constexpr std::array<ParamLawEntry, kParameterCount> kParamLaws {{
    { 0.0f, 1.5f, 0.0f, 0.0f, 1.5f, 0.88f, 0.0f, 1.5f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { -1.0f, 1.0f, 64.0f, -1.0f, 1.0f, 0.0f, -1.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, true },
    { 0.0f, 1.5f, 0.0f, 0.0f, 1.5f, 0.92f, 0.0f, 1.5f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 3.0f, 0.0f, 0.0f, 3.0f, 0.0f, 0.0f, 3.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 40.0f, 18000.0f, 0.0f, 40.0f, 18000.0f, 16000.0f, 40.0f, 18000.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 0.0f, 0.95f, 0.0f, 0.0f, 0.95f, 0.12f, 0.0f, 0.95f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { -24.0f, 24.0f, 0.0f, -24.0f, 24.0f, 0.0f, -24.0f, 24.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { -50.0f, 50.0f, 0.0f, -50.0f, 50.0f, 0.0f, -50.0f, 50.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 8192.0f, 0.0f, 0.0f, 8192.0f, 0.0f, 0.0f, 8192.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { -100.0f, 100.0f, 0.0f, -100.0f, 100.0f, 0.0f, -100.0f, 100.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.5f, 4000.0f, 0.0f, 0.5f, 4000.0f, 2.0f, 0.5f, 4000.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 5.0f, 6000.0f, 0.0f, 5.0f, 6000.0f, 120.0f, 5.0f, 6000.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.72f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 5.0f, 8000.0f, 0.0f, 5.0f, 8000.0f, 260.0f, 5.0f, 8000.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.5f, 0.0f, 0.0f, 1.5f, 0.7f, 0.0f, 1.5f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 40.0f, 18000.0f, 0.0f, 40.0f, 18000.0f, 12000.0f, 40.0f, 18000.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 0.1f, 20.0f, 0.0f, 0.1f, 20.0f, 4.5f, 0.1f, 20.0f, 1.0f, 1.0f, -1, 0u, 0u, 1u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 1.0f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 7.0f, 0.0f, 0.0f, 7.0f, 0.0f, 0.0f, 7.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.35f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.45f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.25f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 1.0f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 7.0f, 0.0f, 0.0f, 7.0f, 2.0f, 0.0f, 7.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 0.28f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false },
    { 0.0f, 1.0f, 0.0f, 0.0f, 1.0f, 1.0f, 0.0f, 1.0f, 1.0f, 1.0f, -1, 0u, 0u, 0u, false }
}};

[[nodiscard]] inline const ParamSpec* findParameterById(std::string_view id) noexcept {
    for (const auto& entry : kParameters) {
        if (entry.id != nullptr && id == entry.id) return &entry;
    }
    return nullptr;
}

} } // namespace ABDRD70::Registry
