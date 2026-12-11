#include "AppConfigModels.h"

AppConfig *AppConfig::defaultInstance = nullptr;

AppConfig::AppConfig(const AppConfig &def)
    : wifiReconnectPeriodMs(def.wifiReconnectPeriodMs),
      applyConfigTimeoutMs(def.applyConfigTimeoutMs),
      saveConfigTimeoutMs(def.saveConfigTimeoutMs),
      configInactivityTimeoutMs(def.configInactivityTimeoutMs),
      configFirstVisitTimeoutMs(def.configFirstVisitTimeoutMs),
      buttonPin(def.buttonPin)
{
}

AppConfig::AppConfig(
    uint32_t wifiReconnectPeriodMs,
    uint32_t applyConfigTimeoutMs,
    uint32_t saveConfigTimeoutMs,
    uint32_t configInactivityTimeoutMs,
    uint32_t configFirstVisitTimeoutMs,
    uint8_t buttonPin) : wifiReconnectPeriodMs(wifiReconnectPeriodMs),
                         applyConfigTimeoutMs(applyConfigTimeoutMs),
                         saveConfigTimeoutMs(saveConfigTimeoutMs),
                         configInactivityTimeoutMs(configInactivityTimeoutMs),
                         configFirstVisitTimeoutMs(configFirstVisitTimeoutMs),
                         buttonPin(buttonPin) {}

const AppConfig &AppConfig::defaultConfig(
    uint32_t wifiReconnectPeriodMs,
    uint32_t applyConfigTimeoutMs,
    uint32_t saveConfigTimeoutMs,
    uint32_t configInactivityTimeoutMs,
    uint32_t configFirstVisitTimeoutMs,
    uint8_t buttonPin)
{
    if (!defaultInstance)
    {
        defaultInstance = new AppConfig(wifiReconnectPeriodMs, applyConfigTimeoutMs, saveConfigTimeoutMs, configInactivityTimeoutMs, configFirstVisitTimeoutMs, buttonPin);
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
    applyConfigTimeoutMs = config.applyConfigTimeoutMs;
    saveConfigTimeoutMs = config.saveConfigTimeoutMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}

void AppConfig::operator=(const AppConfig &config)
{
    wifiReconnectPeriodMs = config.wifiReconnectPeriodMs;
    applyConfigTimeoutMs = config.applyConfigTimeoutMs;
    saveConfigTimeoutMs = config.saveConfigTimeoutMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}

bool AppConfig::operator==(const AppRuntimeConfig &config) const
{
    return wifiReconnectPeriodMs == config.wifiReconnectPeriodMs &&
           applyConfigTimeoutMs == config.applyConfigTimeoutMs &&
           saveConfigTimeoutMs == config.saveConfigTimeoutMs &&
           configInactivityTimeoutMs == config.configInactivityTimeoutMs &&
           configFirstVisitTimeoutMs == config.configFirstVisitTimeoutMs;
} 

AppRuntimeConfig::AppRuntimeConfig(const AppConfig &config)
    : wifiReconnectPeriodMs(config.wifiReconnectPeriodMs),
      applyConfigTimeoutMs(config.applyConfigTimeoutMs),
      saveConfigTimeoutMs(config.saveConfigTimeoutMs),
      configInactivityTimeoutMs(config.configInactivityTimeoutMs),
      configFirstVisitTimeoutMs(config.configFirstVisitTimeoutMs)
{
}

void AppRuntimeConfig::operator=(const AppConfig &config)
{
    wifiReconnectPeriodMs = config.wifiReconnectPeriodMs;
    applyConfigTimeoutMs = config.applyConfigTimeoutMs;
    saveConfigTimeoutMs = config.saveConfigTimeoutMs;
    configInactivityTimeoutMs = config.configInactivityTimeoutMs;
    configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
}