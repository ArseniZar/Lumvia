#include "AppConfigModels.h"

AppConfig *AppConfig::defaultInstance = nullptr;

AppConfig::AppConfig(const AppConfig &def)
    : wifiReconnectPeriodMs(def.wifiReconnectPeriodMs),
      configInactivityTimeoutMs(def.configInactivityTimeoutMs),
      configFirstVisitTimeoutMs(def.configFirstVisitTimeoutMs),
      buttonPin(def.buttonPin)
{
}

AppConfig::AppConfig(
    uint32_t wifiReconnectPeriodMs,
    uint32_t configInactivityTimeoutMs,
    uint32_t configFirstVisitTimeoutMs,
    uint8_t buttonPin) : wifiReconnectPeriodMs(wifiReconnectPeriodMs),
                         configInactivityTimeoutMs(configInactivityTimeoutMs),
                         configFirstVisitTimeoutMs(configFirstVisitTimeoutMs),
                         buttonPin(buttonPin) {}

const AppConfig &AppConfig::defaultConfig(
    uint32_t wifiReconnectPeriodMs,
    uint32_t configInactivityTimeoutMs,
    uint32_t configFirstVisitTimeoutMs,
    uint8_t buttonPin)
{
    if (!defaultInstance)
    {
        defaultInstance = new AppConfig(wifiReconnectPeriodMs, configInactivityTimeoutMs, configFirstVisitTimeoutMs, buttonPin);
    }
    return *defaultInstance;
}

const AppConfig &AppConfig::fromDefault()
{
    return *defaultInstance;
}

void AppConfig::operator=(const AppRuntimeConfig &config)
{
    wifiReconnectPeriodMs = config.wifiReconnectPeriodMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}

void AppConfig::operator=(const AppConfig &config)
{
    wifiReconnectPeriodMs = config.wifiReconnectPeriodMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}

bool AppConfig::operator==(const AppRuntimeConfig &config) const
{
    return wifiReconnectPeriodMs == config.wifiReconnectPeriodMs &&
           configInactivityTimeoutMs == config.configInactivityTimeoutMs &&
           configFirstVisitTimeoutMs == config.configFirstVisitTimeoutMs;
} 

AppRuntimeConfig::AppRuntimeConfig(const AppConfig &config)
    : wifiReconnectPeriodMs(config.wifiReconnectPeriodMs),
      configInactivityTimeoutMs(config.configInactivityTimeoutMs),
      configFirstVisitTimeoutMs(config.configFirstVisitTimeoutMs)
{
}

void AppRuntimeConfig::operator=(const AppConfig &config)
{
    wifiReconnectPeriodMs = config.wifiReconnectPeriodMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}