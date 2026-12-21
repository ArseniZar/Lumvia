#pragma once
#ifndef APP_H
#define APP_H

#include <Arduino.h>
#include <GTimer.h>

#include "AppMode.h"
#include "StateManager.h"

#include "Button.h"

#include "Logger.h"
#include "ConfigManager.h"
#include "MacAddress.h"
#include "DeviceLed.h"
#include "NetworkManager.h"
#include "TelegramBot.h"
#include "WebServer.h"
#include "FirmwareUpdater.h"
#include "AppConfigModels.h"
#include "utils/OptionalUtils.h"

#ifndef WIFI_RECONNECT_PERIOD_MS
#define WIFI_RECONNECT_PERIOD_MS 120000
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
    using NetworkWifiConfigPair = ConfigPair<NetworkWifiConfig, NetworkWifiRuntimeConfig>;
    using TelegramBotConfigPair = ConfigPair<TelegramBotConfig, TelegramBotRuntimeConfig>;
    using WebServerConfigPair = ConfigPair<WebServerConfig, WebServerRuntimeConfig>;
    using AppConfigPair = ConfigPair<AppConfig, AppRuntimeConfig>;

    Logger &logger;
    ConfigManager<DeviceLedConfigPair, NetworkConfigPair, NetworkWifiConfigPair, TelegramBotConfigPair, WebServerConfigPair, AppConfigPair> &config;
    NetworkManager &network;
    WebServer &server;
    const MacAddress mac;
    TelegramBot &bot;
    FirmwareUpdater &firmware;
    DeviceLed<NeoBrgFeature, NeoEsp8266DmaWs2812xMethod> device;

    StateManager<AppMode> modes;

    GTimer<millis> wifiReconnectTimer;
    uint32_t configInactivityTimeoutMs;
    uint32_t configFirstVisitTimeoutMs;
    bool applyPending;
    bool restartPending;
    
    Button button;

    void applyConfig(const AppConfig &config);
    void registerCommands();
    void registerEndpoints();
    void registerModes();
    void registerNetwork();
    void registerButton();

    bool isUserActive();
};
#endif // APP_H