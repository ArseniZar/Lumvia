#include "Logger.h"

Logger &Logger::init()
{
  static Logger instance;
  return instance;
}

Logger::Logger() {}

String24 Logger::timestamp() const
{
  const uint32_t ms = millis();
  const uint32_t totalSec = ms / 1000;

  const uint32_t h = totalSec / 3600;
  const uint8_t m = totalSec / 60 % 60;
  const uint8_t s = totalSec % 60;
  const uint16_t milli = ms % 1000;

  String24 out('[');
  if (h < 10)
    out.add('0');
  out.add(h);
  out.add(m < 10 ? ":0" : ":").add(m);
  out.add(s < 10 ? ":0" : ":").add(s);
  out.add(milli < 10 ? ".00" : milli < 100 ? ".0" : ".").add(milli);
  out.add("] ");
  return out;
}

const __FlashStringHelper *Logger::levelToString(LogLevel level) const
{
  switch (level)
  {
  case LOG_INFO:
    return F("[INFO] ");
  case LOG_WARN:
    return F("[WARN] ");
  case LOG_ERROR:
    return F("[ERROR] ");
  case LOG_DEBUG:
    return F("[DEBUG] ");
  default:
    return F("[UNKNOWN] ");
  }
}
