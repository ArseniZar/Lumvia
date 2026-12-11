#pragma once

inline bool Logger::enabled(LogLevel level)
{
    return level & (LOGGER_LEVEL);
}

inline void Logger::log(LogLevel level, const __FlashStringHelper *message) const
{
    if (!enabled(level))
    {
        return;
    }

    write(level, message);
}

template <typename Callback>
void Logger::log(LogLevel level, Callback message) const
{
    if (!enabled(level))
    {
        return;
    }

    write(level, message());
}

template <typename Message>
void Logger::write(LogLevel level, const Message &message) const
{
    Serial.print(timestamp());
    Serial.print(levelToString(level));
    Serial.print(message);
    Serial.print("\n");
}
