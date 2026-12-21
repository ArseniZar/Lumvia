#pragma once
#ifndef FIRMWARE_UPDATER_H
#define FIRMWARE_UPDATER_H

#include <Arduino.h>
#include <Updater.h>
#include <StreamReader.h>

#include "Logger.h"

enum class FirmwareUpdateResult : uint8_t
{
    Completed,
    TooLarge,
    PrepareFailed,
    InvalidFirmware,
    Incomplete,
    WriteFailed
};

class FirmwareUpdater
{
public:
    static FirmwareUpdater &init(Logger &logger);
    ~FirmwareUpdater() = default;

    FirmwareUpdateResult update(StreamReader &body);

private:
    Logger &logger;

    FirmwareUpdater() = delete;
    FirmwareUpdater(Logger &logger);
};

#endif // FIRMWARE_UPDATER_H
