cmake_minimum_required(VERSION 3.22)
project(ABDRD70 VERSION 0.1.0 LANGUAGES C CXX)
if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

if(DEFINED ENV{ABDSHARED_CODE_DIR} AND NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code")
endif()
set(ABDSHARED_CODE_DIR "${ABDSHARED_CODE_DIR}" CACHE PATH "Path to ABDShared Code directory")

include("${ABDSHARED_CODE_DIR}/PluginWrapper/PluginWrapper.cmake")
abd_init_dry_project()
add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
include("${ABDSHARED_CODE_DIR}/PluginWrapper/SynthFactory.cmake")

set(D70_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${D70_ROOT}/DspSources.cmake")

abd_declare_synth_engine(
    TARGET abdrd70_engine
    ROOT_DIR "${D70_ROOT}"
    SOURCES ${ABDRD70_ADAPTER_SOURCES}
    COMPILE_DEFS ABDRD70_HAS_WORKSPACE_SEEDER=1
    LINK_LIBS ABDShared::StructuredRompler ABDShared::SynthEngines ABDShared::SynthCore ABDShared::DspCore ABDShared::DspEffects ABDShared::DiagnosticProbe ABDShared::PluginWrapper
)

abd_declare_synth_plugin_from_manifest(
    TARGET ABDRD70
    ROOT_DIR "${D70_ROOT}"
    ENGINE_LIB abdrd70_engine
    VERSION "0.1.0"
)

set(D70_ROM_BANK_SIDECAR "${D70_ROOT}/../WORKING FOLDER/ABDSynths/ABDRD70/Banks/Factory/Roland_D70_V110.abdbank")
if(EXISTS "${D70_ROM_BANK_SIDECAR}")
    foreach(_tgt IN ITEMS ABDRD70_Standalone ABDRD70_VST3 ABDRD70_CLAP)
        if(TARGET ${_tgt})
            add_custom_command(TARGET ${_tgt} POST_BUILD
                COMMAND ${CMAKE_COMMAND} -E make_directory "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABDRD70"
                COMMAND ${CMAKE_COMMAND} -E copy_if_different "${D70_ROM_BANK_SIDECAR}" "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABDRD70/Roland_D70_V110.abdbank"
                COMMENT "Staging Roland_D70_V110.abdbank sidecar seed next to ${_tgt}"
            )
        endif()
    endforeach()
endif()

add_executable(ABDRD70_DrySmoke "${D70_ROOT}/Tests/D70DrySmoke.cpp")
target_link_libraries(ABDRD70_DrySmoke PRIVATE abdrd70_engine)
target_compile_definitions(ABDRD70_DrySmoke PRIVATE ABDRD70_TEST_BANK_PATH="${D70_ROM_BANK_SIDECAR}")

enable_testing()
add_test(NAME ABDRD70_DrySmoke COMMAND ABDRD70_DrySmoke)
abd_add_synth_tier1_gate(TARGET ABDRD70_Tier1Gate PLUGIN_TARGET ABDRD70 ENGINE_LIB abdrd70_engine GOLDEN_FILE "${D70_ROOT}/Tests/fixtures/golden_audio.json")
