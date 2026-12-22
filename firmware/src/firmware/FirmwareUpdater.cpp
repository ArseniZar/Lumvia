#include "FirmwareUpdater.h"

FirmwareUpdater &FirmwareUpdater::init(Logger &logger)
{
    static FirmwareUpdater instance(logger);
    return instance;
}

FirmwareUpdater::FirmwareUpdater(Logger &logger) : logger(logger)
{
}

FirmwareUpdateResult FirmwareUpdater::update(StreamReader &body)
{
    const size_t length = body.length();

    if (length > ESP.getFreeSketchSpace())
    {
        logger.log(LOG_WARN, [&]() -> String128
                   { String128 buf; buf.add(F("(FirmwareUpdater::update) Firmware too large, length: ")); buf.add(length); buf.add(F(", free: ")); buf.add(ESP.getFreeSketchSpace()); return buf; });
        return FirmwareUpdateResult::TooLarge;
    }

    logger.log(LOG_INFO, [&]() -> String128
               { String128 buf; buf.add(F("(FirmwareUpdater::update) Firmware upload started, length: ")); buf.add(length); return buf; });

    if (!Update.begin(length))
    {
        logger.log(LOG_ERROR, [&]() -> String128
                   { String128 buf; buf.add(F("(FirmwareUpdater::update) Update prepare failed, error: '")); buf.add(Update.getErrorString().c_str()); buf.add('\''); return buf; });
        return FirmwareUpdateResult::PrepareFailed;
    }

    body.setBlockSize(1024);
    const size_t written = body.writeTo(Update);

    const bool updated = Update.end();

    if (written != length || !updated)
    {
        logger.log(LOG_ERROR, [&]() -> String128
                   { String128 buf; buf.add(F("(FirmwareUpdater::update) Firmware write failed, written: ")); buf.add(written); buf.add(F(", error: '")); buf.add(Update.getErrorString().c_str()); buf.add('\''); return buf; });

        switch (Update.getError())
        {
        case UPDATE_ERROR_OK:
            return FirmwareUpdateResult::Incomplete;
        case UPDATE_ERROR_MAGIC_BYTE:
        case UPDATE_ERROR_NEW_FLASH_CONFIG:
            return FirmwareUpdateResult::InvalidFirmware;
        default:
            return FirmwareUpdateResult::WriteFailed;
        }
    }

    logger.log(LOG_INFO, F("(FirmwareUpdater::update) Firmware written successfully"));
    return FirmwareUpdateResult::Completed;
}
