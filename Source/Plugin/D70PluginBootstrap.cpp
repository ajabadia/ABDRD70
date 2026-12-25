#include "D70PluginAdapter.h"

#if defined(ABDRD70_HAS_WORKSPACE_SEEDER)
#include "PluginWrapper/BanksWorkspaceSeeder.h"
#endif

#include <cstdlib>
#include <filesystem>
#include <memory>
#include <vector>

namespace abd::d70::plugin
{

bool Abdrd70PluginEngine::commitLoadedWavePool(abd::rompler::RomplerBankIndex&& nextIdx, bool append)
{
    auto nextPool = std::make_unique<abd::rompler::RomplerWavePool>();
    const std::size_t loaded = nextIdx.preloadAllWaves(*nextPool);
    if (loaded == 0u) return false;

    std::lock_guard<std::mutex> lk(controlMutex_);
    if (!append) bankIndex_ = std::move(nextIdx);
    const std::size_t total = (append ? mountedWaveCount_.load(std::memory_order_relaxed) : 0u) + loaded;
    mountedWaveCount_.store(total, std::memory_order_relaxed);
    bankMounted_.store(true, std::memory_order_relaxed);
    controlEngine_.attachWavePool(nextPool.get());
    bankSlot_.publishFromControl(std::move(nextPool), total);
    return true;
}

bool Abdrd70PluginEngine::mountBankFromFile(const std::string& filePath, const std::string& bankId, bool append)
{
    if (filePath.empty() || filePath.find('\0') != std::string::npos) return false;
    std::error_code ec;
    const auto canonical = std::filesystem::weakly_canonical(std::filesystem::path(filePath), ec);
    if (ec || canonical.extension() != ".abdbank" || !std::filesystem::is_regular_file(canonical, ec)) return false;
    abd::rompler::RomplerBankIndex nextIdx;
    if (!nextIdx.indexFromFilePath(canonical.string(), bankId)) return false;
    return commitLoadedWavePool(std::move(nextIdx), append);
}

bool Abdrd70PluginEngine::mountBankFromMemory(const void* data, std::size_t sizeBytes, const std::string& bankId, bool append)
{
    if (!data || sizeBytes < 22u) return false;
    abd::rompler::RomplerBankIndex nextIdx;
    if (!nextIdx.indexFromMemory(data, sizeBytes, bankId)) return false;
    return commitLoadedWavePool(std::move(nextIdx), append);
}

bool Abdrd70PluginEngine::bootstrapWorkspaceAndMountBank()
{
#if defined(ABDRD70_HAS_WORKSPACE_SEEDER)
    std::vector<abd::plugin::FactoryBankSeed> seeds;
    abd::plugin::FactoryBankSeed romSeed;
    romSeed.filename = "Roland_D70_V110.abdbank";
    seeds.push_back(std::move(romSeed));
    const auto boot = abd::plugin::ensureModelWorkspace("ABDRD70", seeds);
    if (boot.configured)
    {
        const auto p = abd::plugin::findFactoryBankInWorkspace("ABDRD70", "Roland_D70_V110.abdbank");
        if (!p.empty() && mountBankFromFile(p.string(), "roland_d70_v110", false))
        {
            std::error_code ec;
            for (const auto& entry : std::filesystem::directory_iterator(p.parent_path(), ec))
            {
                if (!entry.is_regular_file()) continue;
                const auto fname = entry.path().filename().string();
                if (entry.path().extension() == ".abdbank" && fname != "Roland_D70_V110.abdbank")
                    (void)mountBankFromFile(entry.path().string(), "", true);
            }
            return true;
        }
    }
#endif
    if (const char* envPath = std::getenv("ABDRD70_BANK_PATH"))
        if (*envPath && std::filesystem::exists(envPath) && mountBankFromFile(envPath)) return true;
    static constexpr const char* kFallbacks[] = {
        "FactoryBanks/ABDRD70/Roland_D70_V110.abdbank",
        "Roland_D70_V110.abdbank",
        "../Roland_D70_V110.abdbank",
    };
    for (const char* p : kFallbacks)
        if (std::filesystem::exists(p) && mountBankFromFile(p)) return true;
    return false;
}

} // namespace abd::d70::plugin
