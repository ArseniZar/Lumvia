#pragma once
#ifndef APP_H
#define APP_H

#include <Arduino.h>
#include <GTimer.h>
#include <uButton.h>

#include "AppMode.h"
#include "StateManager.h"
#include "Logger.h"
#include "ConfigManager.h"
#include "MacAddress.h"
#include "DeviceLed.h"
#include "NetworkManager.h"
#include "TelegramBot.h"
#include "WebServer.h"
#include "AppConfigModels.h"
#include "utils/OptionalUtils.h"

#ifndef WIFI_RECONNECT_PERIOD_MS
#define WIFI_RECONNECT_PERIOD_MS 120000
#endif

#ifndef APPLY_CONFIG_TIMEOUT_MS
#define APPLY_CONFIG_TIMEOUT_MS 2000
#endif

#ifndef SAVE_CONFIG_TIMEOUT_MS
#define SAVE_CONFIG_TIMEOUT_MS 2000
#endif

#ifndef CONFIG_INACTIVITY_TIMEOUT_MS
#define CONFIG_INACTIVITY_TIMEOUT_MS 120000
#endif

#ifndef CONFIG_FIRST_VISIT_TIMEOUT_MS
#define CONFIG_FIRST_VISIT_TIMEOUT_MS 30000
#endif

class App
{
public:
    static App &init();
    void begin();
    void start();
    void update();

private:
    App();

    using DeviceLedConfigPair = ConfigPair<DeviceLedConfig, DeviceLedRuntimeConfig>;
    using NetworkConfigPair = ConfigPair<NetworkConfig, NetworkRuntimeConfig>;
    using TelegramBotConfigPair = ConfigPair<TelegramBotConfig, TelegramBotRuntimeConfig>;
    using WebServerConfigPair = ConfigPair<WebServerConfig, WebServerRuntimeConfig>;
    using AppConfigPair = ConfigPair<AppConfig, AppRuntimeConfig>;

    Logger &logger;
    ConfigManager<DeviceLedConfigPair, NetworkConfigPair, TelegramBotConfigPair, WebServerConfigPair, AppConfigPair> &config;
    NetworkManager &network;
    WebServer &server;
    const MacAddress mac;
    TelegramBot &bot;
    DeviceLed<NeoBrgFeature, NeoEsp8266Dma800KbpsMethod> device;

    StateManager<AppMode> modes;

    GTimer<millis> wifiReconnectTimer;
    GTimer<millis> applyConfigTimer;
    GTimer<millis> saveConfigTimer;
    uint32_t configInactivityTimeoutMs;
    uint32_t configFirstVisitTimeoutMs;

    uButton button; 

    void applyConfig(const AppConfig &config);
    void registerCommands();
    void registerEndpoints();
    void registerModes();

    bool isWifiConnected();
    bool isUserActive();
};
#endif // APP_H