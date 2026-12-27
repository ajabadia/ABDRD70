#include "../Source/Plugin/D70PluginAdapter.h"
#include "Testing/BankCheckHelper.h"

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
    const std::string bankPath = abd::testing::resolveWorkspaceBankPath("ABDRD70", "Roland_D70_V110.abdbank", ABDRD70_TEST_BANK_PATH);
    check(abd::testing::requireBankFile(bankPath, "abdrd70", "ABDRD70", "Roland_D70_V110.abdbank", false),
          "Roland_D70_V110.abdbank exists");
    check(!bankPath.empty() && plugin.mountBankFromFile(bankPath) && plugin.isBankMounted(), "Mounts Roland_D70_V110.abdbank");
    check(plugin.mountedWaveCount() >= 500u, "Mounted >= 500 D-70 PCM waves");
    const std::string drumsPath = abd::testing::resolveWorkspaceBankPath("ABDRD70", "Roland_D_70_L_A_Drums.abdbank");
    check(abd::testing::requireBankFile(drumsPath, "abdrd70", "ABDRD70", "Roland_D_70_L_A_Drums.abdbank", true),
          "Roland_D_70_L_A_Drums.abdbank exists (local_only)");
    if (!drumsPath.empty())
        check(plugin.mountBankFromFile(drumsPath, "roland_d70_drums", true), "Mounts secondary bank Roland_D_70_L_A_Drums.abdbank");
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

    // Canonical *Json RPC contract
    {
        const std::string presets = plugin.handleCustomBridgeCall("getFactoryPresets", "");
        check(presets.find("\"presets\":[{\"index\":0,") != std::string::npos
              && presets.find("\"name\":\"TVF Piano\"") != std::string::npos, "RPC getFactoryPresets returns canonical preset list");
        const std::string bank = plugin.handleCustomBridgeCall("getBankStatus", "");
        const std::string tel = plugin.handleCustomBridgeCall("getTelemetryJson", "");
        const std::string rpcState = plugin.handleCustomBridgeCall("getStateJson", "");
        const std::string rpcSetState = plugin.handleCustomBridgeCall("setStateJson", R"({"stateJson":"{\"reverb.mix\":0.42}"})");
        float rpcMix = 0.0f;
        check(rpcSetState == "{\"ok\":true}" && plugin.getParamByKey("reverb.mix", rpcMix)
              && std::abs(rpcMix - 0.42f) < 0.01f, "RPC setStateJson applies state JSON");
        const std::string rpcGetParam = plugin.handleCustomBridgeCall("getParamByKey", R"({"key":"reverb.mix"})");
        check(rpcGetParam.find("\"ok\":true") != std::string::npos && rpcGetParam.find("\"value\":0.42") != std::string::npos,
              "RPC getParamByKey returns reverb.mix 0.42");
        const std::string unk = plugin.handleCustomBridgeCall("noSuchMethod", "");
        check(bank.find("\"presetCount\":128") != std::string::npos, "RPC getBankStatus reports presetCount 128");
        check(tel.find("\"peakL\":") != std::string::npos && tel.find("\"peakR\":") != std::string::npos,
              "RPC getTelemetryJson returns peak telemetry");
        check(rpcState.find("\"formatId\":\"abd_structured_rompler_state\"") != std::string::npos && rpcState.find("\"engineTypeId\":\"d70_synth\"") != std::string::npos, "RPC getStateJson returns canonical state");
        check(unk == "{\"ok\":false,\"error\":\"unknown_method\"}", "RPC unknown method returns canonical error");
    }

    std::printf("ABDRD70_DrySmoke: %d passed, %d failed\n", passed, failed);
    return failed == 0 ? 0 : 1;
}
