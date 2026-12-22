#include "../Source/Plugin/D70PluginAdapter.h"

#include <cmath>
#include <cstdio>
#include <filesystem>
#include <string>
#include <vector>

int main()
{
    int passed = 0, failed = 0;
    auto check = [&](bool cond, const char* msg) {
        if (cond) { ++passed; std::printf("[PASS] %s\n", msg); }
        else      { ++failed; std::printf("[FAIL] %s\n", msg); }
    };

    abd::d70::plugin::Abdrd70PluginEngine plugin;
    check(std::string(plugin.getEngineTypeId()) == "d70_synth", "typeId == d70_synth");
    check(std::string(plugin.getEngineDisplayName()) == "ABDRD70", "displayName == ABDRD70");
    check(plugin.getParamCount() == 28u, "paramCount == 28");
    check(plugin.getFactoryPresetCount() == 128, "factoryPresetCount == 128");
    check(std::string(plugin.getFactoryPresetName(0)) == "TVF Piano", "preset 0 == TVF Piano");

    plugin.prepare(48000.0, 256);
    const std::string bankPath = ABDRD70_TEST_BANK_PATH;
    check(std::filesystem::exists(bankPath), "Roland_D70_V110.abdbank exists");
    check(plugin.mountBankFromFile(bankPath) && plugin.isBankMounted(), "Mounts Roland_D70_V110.abdbank");
    check(plugin.mountedWaveCount() >= 500u, "Mounted >= 500 D-70 PCM waves");
    std::printf("[INFO] Mounted wave count: %zu\n", plugin.mountedWaveCount());

    std::vector<float> bufL(256, 0.0f), bufR(256, 0.0f);
    for (int idx : { 0, 2, 8, 32, 64, 96 })
    {
        plugin.allNotesOff(); plugin.reset();
        const bool ok = plugin.loadFactoryPreset(idx);
        plugin.noteOn(60, 0.9f, 0.0f);
        double energy = 0.0; bool finite = true;
        for (int b = 0; b < 12; ++b)
        {
            (void)plugin.renderBlock(bufL.data(), bufR.data(), 256);
            for (int i = 0; i < 256; ++i)
            {
                if (!std::isfinite(bufL[i]) || !std::isfinite(bufR[i])) finite = false;
                energy += static_cast<double>(bufL[i]) * bufL[i] + static_cast<double>(bufR[i]) * bufR[i];
            }
        }
        char label[96];
        std::snprintf(label, sizeof(label), "Preset #%d (%s) renders finite non-silent stereo audio", idx, plugin.getFactoryPresetName(idx));
        check(ok && finite && energy > 1.0e-6, label);
    }

    check(plugin.setParamByKey("p1.altStart", 256.0f) && plugin.setParamByKey("p1.filterMode", 2.0f) && plugin.setParamByKey("p1.ampAttackMs", 15.0f),
          "Sets DLM altStart, TVF filterMode & DAW ampAttackMs alias");
    const std::string st = plugin.serializeStateJson();
    check(!st.empty() && plugin.deserializeStateJson(st), "State JSON round-trip succeeds");

    // Canonical *Json RPC contract (aligned with ABDRD50 / ABDRD110)
    {
        const std::string presets = plugin.handleCustomBridgeCall("getFactoryPresets", "");
        const std::string bank = plugin.handleCustomBridgeCall("getBankStatus", "");
        const std::string tel = plugin.handleCustomBridgeCall("getTelemetryJson", "");
        const std::string st = plugin.handleCustomBridgeCall("getStateJson", "");
        const std::string unk = plugin.handleCustomBridgeCall("noSuchMethod", "");
        check(presets.find("\"presets\":[{\"index\":0,") != std::string::npos, "RPC getFactoryPresets returns { presets: [...] }");
        check(bank.find("\"presetCount\":") != std::string::npos, "RPC getBankStatus reports presetCount");
        check(tel.find("\"peakL\"") != std::string::npos, "RPC getTelemetryJson returns telemetry");
        check(!st.empty() && st.front() == '{', "RPC getStateJson returns JSON state");
        check(unk.find("unknown_method") != std::string::npos, "RPC unknown method reports unknown_method");
    }

    std::printf("ABDRD70_DrySmoke: %d passed, %d failed\n", passed, failed);
    return failed == 0 ? 0 : 1;
}
