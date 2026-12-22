cmake_minimum_required(VERSION 3.22)
project(ABDRD70 VERSION 0.1.0 LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

set(ABDSHARED_BUILD_AUTOUPDATER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREDRIVERS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_BANKMANAGER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_AUDIOCOMPARATOR OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_PLUGINWRAPPER ON CACHE BOOL "" FORCE)

if(DEFINED ENV{ABDSHARED_CODE_DIR} AND NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code")
endif()
set(ABDSHARED_CODE_DIR "${ABDSHARED_CODE_DIR}" CACHE PATH "Path to ABDShared Code directory")
get_filename_component(ABDSHARED_SOURCE_ROOT "${ABDSHARED_CODE_DIR}" DIRECTORY)
add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
set(D70_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${D70_ROOT}/DspSources.cmake")

add_library(abdrd70_engine STATIC ${ABDRD70_ADAPTER_SOURCES})
target_compile_definitions(abdrd70_engine PRIVATE ABDRD70_HAS_WORKSPACE_SEEDER=1)
target_include_directories(abdrd70_engine PUBLIC "${D70_ROOT}/Source" "${ABDSHARED_CODE_DIR}" "${ABDSHARED_SOURCE_ROOT}/SDKs/choc")
if(MSVC)
    target_compile_options(abdrd70_engine PRIVATE /W4 /wd4324 /permissive- /Zc:__cplusplus /Zc:inline)
else()
    target_compile_options(abdrd70_engine PRIVATE -Wall -Wextra -Wpedantic)
endif()
target_link_libraries(abdrd70_engine PUBLIC ABDShared::StructuredRompler ABDShared::SynthEngines ABDShared::SynthCore ABDShared::DspCore ABDShared::DspEffects ABDShared::DiagnosticProbe ABDShared::PluginWrapper)

abd_add_synth_plugin(
    TARGET ABDRD70
    OUTPUT_NAME "ABDRD70"
    ENGINE_LIB abdrd70_engine
    WEBUI_DIST_DIR "${D70_ROOT}/WebUI/dist"
    WEBUI_SOURCE_DIR "${D70_ROOT}/WebUI"
    BUNDLE_IDENTIFIER "com.abdsynths.abdrd70"
    BUNDLE_VERSION "0.1.0"
    VST3_TUID "414244534437303053594E5448303031"
    AU_MANUFACTURER_NAME "ABD Synths"
    AU_MANUFACTURER_CODE "ABDS"
    AU_SUBTYPE_CODE "RD70"
)

if(WIN32 AND TARGET ABDRD70_Standalone AND EXISTS "${D70_ROOT}/Assets/icons/abdrd70.rc")
    target_sources(ABDRD70_Standalone PRIVATE "${D70_ROOT}/Assets/icons/abdrd70.rc")
endif()

set(D70_ROM_BANK_SIDECAR "${D70_ROOT}/Roland_D70_V110.abdbank")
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
