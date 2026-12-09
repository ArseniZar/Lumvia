#pragma once
#ifndef LOGGER_H
#define LOGGER_H

#include <Arduino.h>
#include <StringN.h>

#ifndef LOGGER_LEVEL
#define LOGGER_LEVEL LOG_INFO | LOG_WARN | LOG_DEBUG | LOG_ERROR
#endif

enum LogLevel : uint8_t
{
    LOG_INFO = 0x01,
    LOG_WARN = 0x02,
    LOG_DEBUG = 0x04,
    LOG_ERROR = 0x08,
    LOG_NONE = 0x00,
};

class Logger
{
public:
    static Logger &init();

    // Static text: logger.log(LOG_INFO, F("text"));
    void log(LogLevel level, const __FlashStringHelper *message) const;

    // Text with variables, built lazily only when the level is enabled:
    // logger.log(LOG_INFO, [&]() -> String128 { ... });
    template <typename Callback>
    void log(LogLevel level, Callback message) const;

private:
    Logger();
    static bool enabled(LogLevel level);
    template <typename Message>
    void write(LogLevel level, const Message &message) const;
    const __FlashStringHelper *levelToString(LogLevel level) const;
    String24 timestamp() const;
};
#include "Logger.tpp"

#endif