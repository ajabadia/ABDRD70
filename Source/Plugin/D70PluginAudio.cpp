#include "D70PluginAdapter.h"

#include <algorithm>
#include <cmath>
#include <cstring>

namespace abd::d70::plugin
{

void Abdrd70PluginEngine::noteOn(int m, float v, float a) noexcept { (void)uiQueue_.push({ UiCommand::Type::NoteOn, std::clamp(m, 0, 127), std::clamp(v, 0.0f, 1.0f), a }); }
void Abdrd70PluginEngine::noteOff(int m) noexcept { (void)uiQueue_.push({ UiCommand::Type::NoteOff, std::clamp(m, 0, 127), 0.0f, 0.0f }); }
void Abdrd70PluginEngine::allNotesOff() noexcept { (void)uiQueue_.push({ UiCommand::Type::AllNotesOff, 0, 0.0f, 0.0f }); }
void Abdrd70PluginEngine::setSustainPedal(bool d) noexcept { (void)uiQueue_.push({ UiCommand::Type::Sustain, d ? 1 : 0, 0.0f, 0.0f }); }

void Abdrd70PluginEngine::drainUiQueueLocked() noexcept
{
    UiCommand cmd {};
    while (uiQueue_.pop(cmd))
    {
        if (cmd.type == UiCommand::Type::NoteOn) engine_.noteOn(cmd.a, cmd.b, cmd.c);
        else if (cmd.type == UiCommand::Type::NoteOff) engine_.noteOff(cmd.a);
        else if (cmd.type == UiCommand::Type::AllNotesOff) engine_.allNotesOff();
        else if (cmd.type == UiCommand::Type::Sustain) engine_.setSustainPedal(cmd.a != 0);
        else if (cmd.type == UiCommand::Type::LoadPreset) (void)loadFactoryPresetLocked(cmd.a);
        else if (cmd.type == UiCommand::Type::PitchBend) { liveTransport_.pitchBendSemitones = cmd.b; engine_.setTransportContext(liveTransport_); }
        else if (cmd.type == UiCommand::Type::ModWheel) { liveTransport_.modWheel01 = cmd.b; engine_.setTransportContext(liveTransport_); }
    }
}

void Abdrd70PluginEngine::applyPendingProgramChangeLocked() noexcept
{
    const int p = pendingProgramChange_.exchange(-1, std::memory_order_relaxed);
    if (p >= 0 && p < getFactoryPresetCount()) (void)loadFactoryPresetLocked(p);
}

void Abdrd70PluginEngine::handleRawMidi(const std::uint8_t* data, std::size_t size) noexcept
{
    if (!data || size == 0) return;
    const std::uint8_t status = data[0] & 0xF0u;
    std::unique_lock<std::mutex> lk(engineMutex_, std::try_to_lock);
    if (!lk.owns_lock())
    {
        if (status == 0x90u && size >= 3)
        {
            const int n = data[1] & 0x7Fu, v = data[2] & 0x7Fu;
            if (v > 0) (void)uiQueue_.push({ UiCommand::Type::NoteOn, n, static_cast<float>(v) / 127.0f, 0.0f });
            else (void)uiQueue_.push({ UiCommand::Type::NoteOff, n, 0.0f, 0.0f });
        }
        else if (status == 0x80u && size >= 2) (void)uiQueue_.push({ UiCommand::Type::NoteOff, static_cast<int>(data[1] & 0x7Fu), 0.0f, 0.0f });
        else if (status == 0xB0u && size >= 3)
        {
            const int cc = data[1] & 0x7Fu, val = data[2] & 0x7Fu;
            if (cc == 64) (void)uiQueue_.push({ UiCommand::Type::Sustain, val >= 64 ? 1 : 0, 0.0f, 0.0f });
            else if (cc == 1) (void)uiQueue_.push({ UiCommand::Type::ModWheel, 0, static_cast<float>(val) / 127.0f, 0.0f });
            else if (cc == 120 || cc == 123) (void)uiQueue_.push({ UiCommand::Type::AllNotesOff, 0, 0.0f, 0.0f });
        }
        else if (status == 0xE0u && size >= 3)
        {
            const int raw14 = (data[1] & 0x7Fu) | ((data[2] & 0x7Fu) << 7);
            (void)uiQueue_.push({ UiCommand::Type::PitchBend, 0, (static_cast<float>(raw14 - 8192) / 8192.0f) * 2.0f, 0.0f });
        }
        else if (status == 0xC0u && size >= 2)
        {
            const int prog = data[1] & 0x7Fu;
            if (prog < getFactoryPresetCount()) pendingProgramChange_.store(prog, std::memory_order_relaxed);
        }
        return;
    }

    if (status == 0x90u && size >= 3)
    {
        const int n = data[1] & 0x7Fu, v = data[2] & 0x7Fu;
        if (v > 0) engine_.noteOn(n, static_cast<float>(v) / 127.0f, 0.0f);
        else engine_.noteOff(n);
    }
    else if (status == 0x80u && size >= 2) engine_.noteOff(static_cast<int>(data[1] & 0x7Fu));
    else if (status == 0xB0u && size >= 3)
    {
        const int cc = data[1] & 0x7Fu, val = data[2] & 0x7Fu;
        const float norm = static_cast<float>(val) / 127.0f;
        if (cc == 1) { liveTransport_.modWheel01 = norm; engine_.setTransportContext(liveTransport_); }
        else if (cc == 7) (void)engine_.setParamByKey("level", norm * 1.5f);
        else if (cc == 10) (void)engine_.setParamByKey("pan", norm * 2.0f - 1.0f);
        else if (cc == 64) engine_.setSustainPedal(val >= 64);
        else if (cc == 71) (void)engine_.setParamByKey("p1.resonance", norm * 0.95f);
        else if (cc == 74) (void)engine_.setParamByKey("p1.cutoffHz", 40.0f * std::pow(450.0f, norm));
        else if (cc == 91) { fxRevMix_ = norm; applyFxParamsLocked(); }
        else if (cc == 93) { fxChorusMix_ = norm; applyFxParamsLocked(); }
        else if (cc == 120 || cc == 123) engine_.allNotesOff();
    }
    else if (status == 0xE0u && size >= 3)
    {
        const int raw14 = (data[1] & 0x7Fu) | ((data[2] & 0x7Fu) << 7);
        liveTransport_.pitchBendSemitones = (static_cast<float>(raw14 - 8192) / 8192.0f) * 2.0f;
        engine_.setTransportContext(liveTransport_);
    }
    else if (status == 0xC0u && size >= 2)
    {
        const int prog = data[1] & 0x7Fu;
        if (prog < getFactoryPresetCount()) pendingProgramChange_.store(prog, std::memory_order_relaxed);
    }
}

bool Abdrd70PluginEngine::renderBlock(float* outL, float* outR, int numSamples) noexcept
{
    if (!outL || !outR || numSamples <= 0) return false;
    std::memset(outL, 0, sizeof(float) * static_cast<std::size_t>(numSamples));
    std::memset(outR, 0, sizeof(float) * static_cast<std::size_t>(numSamples));
    std::unique_lock<std::mutex> lk(engineMutex_, std::try_to_lock);
    if (!lk.owns_lock()) return false;

    drainUiQueueLocked();
    applyPendingProgramChangeLocked();
    const bool active = engine_.renderBlock(outL, outR, numSamples);
    dac32k_.processStereo(outL, outR, numSamples);
    if (fxChorusOn_ >= 0.5f && fxChorusMix_ > 0.001f)
    {
        float cL[64], cR[64];
        for (int off = 0; off < numSamples; off += 64)
        {
            const int n = std::min(64, numSamples - off);
            chorus_.process(outL + off, outR + off, cL, cR, n);
            for (int i = 0; i < n; ++i) { outL[off + i] += cL[i]; outR[off + i] += cR[i]; }
        }
    }
    if (fxRevOn_ >= 0.5f && fxRevMix_ > 0.001f)
    {
        float rL[64], rR[64];
        for (int off = 0; off < numSamples; off += 64)
        {
            const int n = std::min(64, numSamples - off);
            reverb_.process(outL + off, outR + off, rL, rR, n);
            for (int i = 0; i < n; ++i) { outL[off + i] += rL[i]; outR[off + i] += rR[i]; }
        }
    }
    if (probe_.isEnabled())
    {
        for (int i = 0; i < numSamples; ++i)
        {
            const float s = probe_.nextSample();
            outL[i] += s;
            outR[i] += s;
        }
    }
    float pL = 0.0f, pR = 0.0f;
    for (int i = 0; i < numSamples; ++i)
    {
        float l = std::isfinite(outL[i]) ? std::clamp(outL[i], -4.0f, 4.0f) : 0.0f;
        float r = std::isfinite(outR[i]) ? std::clamp(outR[i], -4.0f, 4.0f) : 0.0f;
        if (std::fabs(l) < 1.0e-18f) l = 0.0f;
        if (std::fabs(r) < 1.0e-18f) r = 0.0f;
        outL[i] = l; outR[i] = r;
        pL = std::max(pL, std::fabs(l)); pR = std::max(pR, std::fabs(r));
    }
    activeVoices_.store(voicePool_.getActiveVoiceCount(), std::memory_order_relaxed);
    peakL_.store(pL, std::memory_order_relaxed); peakR_.store(pR, std::memory_order_relaxed);
    return active || probe_.isEnabled() || pL > 1e-6f || pR > 1e-6f;
}

} // namespace abd::d70::plugin
