cmake_minimum_required(VERSION 3.22)
project(ABDRD70_Headless VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

enable_testing()

if(NOT ABDSHARED_CODE_DIR AND DEFINED ENV{ABDSHARED_CODE_DIR})
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../ABDShared/Code")
endif()
set(ABDSHARED_BUILD_SYNTHCORE_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_SYNTHENGINES_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_DSPCORE_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_DSPEFFECTS_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREDRIVERS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREMIDIDETECT OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_BANKMANAGER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_PLUGINWRAPPER OFF CACHE BOOL "" FORCE)

add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
include("${CMAKE_CURRENT_LIST_DIR}/DspSources.cmake")

add_executable(ABDRD70_DrySmoke
    Tests/D70DrySmoke.cpp
    ${ABDRD70_ADAPTER_SOURCES}
)
target_include_directories(ABDRD70_DrySmoke PRIVATE
    "${CMAKE_CURRENT_LIST_DIR}/Source"
    "${ABDSHARED_CODE_DIR}"
    "${ABDSHARED_CODE_DIR}/../SDKs/choc"
)
target_compile_definitions(ABDRD70_DrySmoke PRIVATE
    ABDRD70_TEST_BANK_PATH="${CMAKE_CURRENT_LIST_DIR}/../WORKING FOLDER/ABDSynths/ABDRD70/Banks/Factory/Roland_D70_V110.abdbank"
)
target_link_libraries(ABDRD70_DrySmoke PRIVATE
    ABDShared::StructuredRompler
    ABDShared::SynthEngines
    ABDShared::SynthCore
    ABDShared::DspCore
    ABDShared::DspEffects
    ABDShared::DiagnosticProbe
    ABDShared::Testing
)
add_test(NAME ABDRD70_DrySmoke COMMAND ABDRD70_DrySmoke)

add_executable(ABDRD70_PluginAdapterTests
    Tests/D70PluginAdapterTests.cpp
    ${ABDRD70_ADAPTER_SOURCES}
)
target_include_directories(ABDRD70_PluginAdapterTests PRIVATE
    "${CMAKE_CURRENT_LIST_DIR}/Source"
    "${ABDSHARED_CODE_DIR}"
    "${ABDSHARED_CODE_DIR}/../SDKs/choc"
)
target_compile_definitions(ABDRD70_PluginAdapterTests PRIVATE
    ABDRD70_TEST_BANK_PATH="${CMAKE_CURRENT_LIST_DIR}/../WORKING FOLDER/ABDSynths/ABDRD70/Banks/Factory/Roland_D70_V110.abdbank"
)
target_link_libraries(ABDRD70_PluginAdapterTests PRIVATE
    ABDShared::StructuredRompler
    ABDShared::SynthEngines
    ABDShared::SynthCore
    ABDShared::DspCore
    ABDShared::DspEffects
    ABDShared::DiagnosticProbe
    ABDShared::Testing
)
add_test(NAME ABDRD70_PluginAdapterTests COMMAND ABDRD70_PluginAdapterTests)
