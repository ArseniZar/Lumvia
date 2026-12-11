#include "App.h"

App::App() : logger(Logger::init()),
             config(ConfigManager<DeviceLedConfigPair, NetworkConfigPair, TelegramBotConfigPair, WebServerConfigPair, AppConfigPair>::init(logger)),
             network(NetworkManager::init(logger)),
             server(WebServer::init(logger, config.getConfig<WebServerConfig>().port)),
             mac(network.getMacAddress()),
             bot(TelegramBot::init(logger, mac)),
             device(logger, mac, config.getConfig<DeviceLedConfig>().pin, config.getConfig<DeviceLedConfig>().countLed),

             modes(logger),

             wifiReconnectTimer(WIFI_RECONNECT_PERIOD_MS, false, GTMode::Interval),
             applyConfigTimer(APPLY_CONFIG_TIMEOUT_MS, false, GTMode::Overflow),
             saveConfigTimer(SAVE_CONFIG_TIMEOUT_MS, false, GTMode::Timeout),
             configInactivityTimeoutMs(CONFIG_INACTIVITY_TIMEOUT_MS),
             configFirstVisitTimeoutMs(CONFIG_FIRST_VISIT_TIMEOUT_MS),

             button(config.getConfig<AppConfig>().buttonPin, INPUT_PULLUP)

{
}

App &App::init()
{
    static App instance;
    return instance;
}

void App::begin()
{
    config.begin();
    config.reset();

    device.applyConfig(config.getConfig<DeviceLedConfig>());
    device.begin();

    server.applyConfig(config.getConfig<WebServerConfig>());
    registerEndpoints();
    server.begin();

    network.applyConfig(config.getConfig<NetworkConfig>());
    network.begin();

    bot.applyConfig(config.getConfig<TelegramBotConfig>());
    registerCommands();
    bot.begin();

    registerModes();

    this->applyConfig(config.getConfig<AppConfig>());
}

void App::start()
{
    // TEMP: mDNS disabled while investigating the WDT reset after CONFIG -> WORK
    // network.startMDNS();
    server.start();
    modes.start(AppMode::WORK);
}

void App::update()
{
    network.tick();
    server.tick();
    button.tick();

    modes.tick();

    if (applyConfigTimer.tick())
    {
        device.applyConfig(config.getConfig<DeviceLedConfig>());
        server.applyConfig(config.getConfig<WebServerConfig>());
        bot.applyConfig(config.getConfig<TelegramBotConfig>());
        network.applyConfig(config.getConfig<NetworkConfig>());
        this->applyConfig(config.getConfig<AppConfig>());
        applyConfigTimer.stop();
    }

    if ((!applyConfigTimer.running() || applyConfigTimer.tick()) && saveConfigTimer.tick())
    {
        config.save();
    }
}

void App::registerModes()
{
    modes.onEnter(AppMode::CONFIG, [this]()
                  {
                      logger.log(LOG_INFO, F("(App::registerModes) Entering CONFIG mode"));
                      network.startAP();
                      network.startDNS();
                      server.startCaptivePortal();
                      wifiReconnectTimer.start();
                  });

    modes.onTick(AppMode::CONFIG, [this]()
                 {
                     const bool wifiConnected = isWifiConnected();

                     if (!wifiConnected && !isUserActive() && wifiReconnectTimer.tick())
                     {
                         const auto &networkConfig = config.getConfig<NetworkConfig>();
                         network.attemptConnectionAsync(networkConfig.ssid, networkConfig.password);
                     }

                     if (wifiConnected)
                     {
                         auto networkConfig = config.getConfig<NetworkConfig>();
                         const bool ssidChanged = (strcmp(network.getSsid(), networkConfig.ssid.c_str()) != 0);
                         const bool passChanged = (strcmp(network.getPass(), networkConfig.password.c_str()) != 0);

                         if (ssidChanged || passChanged)
                         {
                             networkConfig.ssid = network.getSsid();
                             networkConfig.password = network.getPass();
                             config.updateConfig(networkConfig);
                         }
                     }
                 });

    modes.onExit(AppMode::CONFIG, [this]()
                 {
                     logger.log(LOG_INFO, F("(App::registerModes) Leaving CONFIG mode"));
                     server.stopCaptivePortal();
                     network.stopDNS();
                     network.stopAP();
                     wifiReconnectTimer.stop();
                 });

    modes.onTick(AppMode::WORK, [this]()
                 { bot.tick(); });

    modes.addTransition(AppMode::WORK, AppMode::CONFIG, [this]()
                        { return button.hold() || !isWifiConnected(); });

    modes.addTransition(AppMode::CONFIG, AppMode::WORK, [this]()
                        {
                            const bool applyConfigTimerCheck = (!applyConfigTimer.running() || applyConfigTimer.tick());
                            return isWifiConnected() && !isUserActive() && applyConfigTimerCheck; });
}

bool App::isWifiConnected()
{
    return network.getStatusWifi() == ConnState::WL_CONNECTED;
}

bool App::isUserActive()
{
    const uint32_t sinceEntered = modes.getTimeInState();
    const uint32_t sinceHeartbeat = millis() - server.getLastHeartbeatTime();
    const uint32_t sinceFinish = millis() - server.getLastFinishTime();

    // Finished in this session and the page has not been reopened since
    if (sinceFinish <= sinceEntered && sinceFinish <= sinceHeartbeat)
        return false;

    if (sinceHeartbeat <= sinceEntered)
        return sinceHeartbeat < configInactivityTimeoutMs;

    return sinceEntered < configFirstVisitTimeoutMs;
}

void App::applyConfig(const AppConfig &config)
{
    if (wifiReconnectTimer.getTime() != config.wifiReconnectPeriodMs)
    {
        wifiReconnectTimer.setTime(config.wifiReconnectPeriodMs);

        logger.log(LOG_DEBUG, F("(App::applyConfig) Updated: wifiReconnectPeriodMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(App::applyConfig) Unchanged: wifiReconnectPeriodMs"));
    }

    if (applyConfigTimer.getTime() != config.applyConfigTimeoutMs)
    {
        applyConfigTimer.setTime(config.applyConfigTimeoutMs);

        logger.log(LOG_DEBUG, F("(App::applyConfig) Updated: applyConfigTimeoutMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(App::applyConfig) Unchanged: applyConfigTimeoutMs"));
    }

    if (saveConfigTimer.getTime() != config.saveConfigTimeoutMs)
    {
        saveConfigTimer.setTime(config.saveConfigTimeoutMs);

        logger.log(LOG_DEBUG, F("(App::applyConfig) Updated: saveConfigTimeoutMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(App::applyConfig) Unchanged: saveConfigTimeoutMs"));
    }

    if (configInactivityTimeoutMs != config.configInactivityTimeoutMs)
    {
        configInactivityTimeoutMs = config.configInactivityTimeoutMs;
        logger.log(LOG_DEBUG, F("(App::applyConfig) Updated: configInactivityTimeoutMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(App::applyConfig) Unchanged: configInactivityTimeoutMs"));
    }

    if (configFirstVisitTimeoutMs != config.configFirstVisitTimeoutMs)
    {
        configFirstVisitTimeoutMs = config.configFirstVisitTimeoutMs;
        logger.log(LOG_DEBUG, F("(App::applyConfig) Updated: configFirstVisitTimeoutMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(App::applyConfig) Unchanged: configFirstVisitTimeoutMs"));
    }
}

void App::registerCommands()
{
    using namespace api::telegram;

    bot.registerCommand<void, api::SuccessResponse<GetInfoLedDeviceResponse>>(
        "scan",
        [this]() -> api::SuccessResponse<GetInfoLedDeviceResponse>
        {
            return api::SuccessResponse<GetInfoLedDeviceResponse>(
                200,
                GetInfoLedDeviceResponse(
                    device.getName(),
                    network.getMdnsName(),
                    ModelBaseResponse("scan", device.getMacAddress().getEUI48Str().c_str())));
        });

    bot.registerCommand<UpdateLedDeviceRequest, void>(
        "update",
        [this](UpdateLedDeviceRequest &request) -> void
        {
            device.setColor(request.color);
            device.setPower(request.status);
        });

    bot.registerCommand<void, api::SuccessResponse<GetStateLedDeviceResponse>>(
        "state",
        [this]() -> api::SuccessResponse<GetStateLedDeviceResponse>
        {
            return api::SuccessResponse<GetStateLedDeviceResponse>(
                200,
                GetStateLedDeviceResponse(
                    device.getColor(),
                    device.getStatus(),
                    ModelBaseResponse("state", device.getMacAddress().getEUI48Str().c_str())));
        });
}

void App::registerEndpoints()
{
    using namespace api::webserver;

    server.registerEndpoint<void, api::SuccessResponse<ScanWifiNetworkStartedResponse>>(
        "/api/v1/network/scan",
        HTTPMethod::POST,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<ScanWifiNetworkStartedResponse>
        {
            return api::SuccessResponse<ScanWifiNetworkStartedResponse>(
                200,
                ScanWifiNetworkStartedResponse(network.scanWifiNetworksAsync(), ModelBaseResponse()));
        });

    server.registerEndpoint<void, std::variant<api::SuccessResponse<ScanWifiNetworkResponse>, api::SuccessResponse<GetScanStatusResponse>>>(
        "/api/v1/network/scan",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> std::variant<api::SuccessResponse<ScanWifiNetworkResponse>, api::SuccessResponse<GetScanStatusResponse>>
        {
            ScanState scanStatus = network.getStatusScan();
            if (scanStatus == ScanState::COMPLETED)
            {
                return api::SuccessResponse<ScanWifiNetworkResponse>(
                    200,
                    ScanWifiNetworkResponse(
                        network.getScanWifiNetworksAsyncResults(),
                        ModelBaseResponse()));
            }
            else
            {
                return api::SuccessResponse<GetScanStatusResponse>(
                    200,
                    GetScanStatusResponse(network.getStatusScan(), ModelBaseResponse()));
            }
        });

    server.registerEndpoint<ConnectWifiNetworkRequest, api::SuccessResponse<ConnectWifiNetworkStartedResponse>>(
        "/api/v1/network/connect",
        HTTPMethod::POST,
        EndpointType::Config,
        [this](ConnectWifiNetworkRequest &request) -> api::SuccessResponse<ConnectWifiNetworkStartedResponse>
        {
            return api::SuccessResponse<ConnectWifiNetworkStartedResponse>(
                200,
                ConnectWifiNetworkStartedResponse(
                    network.attemptConnectionAsync(request.ssid.c_str(), request.password.c_str()),
                    ModelBaseResponse()));
        });

    server.registerEndpoint<void, api::SuccessResponse<GetWifiStatusResponse>>(
        "/api/v1/network/connect",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<GetWifiStatusResponse>
        {
            return api::SuccessResponse<GetWifiStatusResponse>(
                200,
                GetWifiStatusResponse(network.getStatusWifi(), ModelBaseResponse()));
        });

    server.registerEndpoint<UpdateNetworkConfigRequest, void>(
        "/api/v1/config/network",
        HTTPMethod::PATCH,
        EndpointType::Config,
        [this](UpdateNetworkConfigRequest &request) -> void
        {
            NetworkConfig networkConfig = config.getConfig<NetworkConfig>();
            fromOptional(request.apSsid, networkConfig.apSsid);
            fromOptional(request.apPassword, networkConfig.apPassword);
            fromOptional(request.mdnsName, networkConfig.mdnsName);
            fromOptional(request.wifiConnectionTimeoutMs, networkConfig.wifiConnectionTimeoutMs);

            config.updateConfig(networkConfig);
            applyConfigTimer.start();
        });

    server.registerEndpoint<void, api::SuccessResponse<GetNetworkConfigResponse>>(
        "/api/v1/config/network",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<GetNetworkConfigResponse>
        {
            const auto &networkConfig = config.getConfig<NetworkConfig>();
            return api::SuccessResponse<GetNetworkConfigResponse>(
                200,
                GetNetworkConfigResponse(
                    networkConfig.ssid,
                    networkConfig.password,
                    networkConfig.apSsid,
                    networkConfig.apPassword,
                    networkConfig.mdnsName,
                    networkConfig.wifiConnectionTimeoutMs,
                    ModelBaseResponse()));
        });

    server.registerEndpoint<void, void>(
        "/api/v1/config/network",
        HTTPMethod::DELETE,
        EndpointType::Config,
        [this]()
        {
            config.resetConfig<NetworkConfig>();
            applyConfigTimer.start();
        });

    server.registerEndpoint<UpdateDeviceLedConfigRequest, void>(
        "/api/v1/config/deviceled",
        HTTPMethod::PATCH,
        EndpointType::Config,
        [this](UpdateDeviceLedConfigRequest &request) -> void
        {
            DeviceLedConfig deviceLedConfig = config.getConfig<DeviceLedConfig>();
            fromOptional(request.countLed, deviceLedConfig.countLed);
            fromOptional(request.deviceName, deviceLedConfig.deviceName);

            config.updateConfig(deviceLedConfig);
            applyConfigTimer.start();
        });

    server.registerEndpoint<void, api::SuccessResponse<GetDeviceLedConfigResponse>>(
        "/api/v1/config/deviceled",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<GetDeviceLedConfigResponse>
        {
            const auto &deviceLedConfig = config.getConfig<DeviceLedConfig>();
            return api::SuccessResponse<GetDeviceLedConfigResponse>(
                200,
                GetDeviceLedConfigResponse(
                    deviceLedConfig.pin,
                    deviceLedConfig.countLed,
                    deviceLedConfig.deviceName,
                    ModelBaseResponse()));
        });

    server.registerEndpoint<void, void>(
        "/api/v1/config/deviceled",
        HTTPMethod::DELETE,
        EndpointType::Config,
        [this]()
        {
            config.resetConfig<DeviceLedConfig>();
            applyConfigTimer.start();
        });

    server.registerEndpoint<UpdateTelegramBotConfigRequest, void>(
        "/api/v1/config/telegrambot",
        HTTPMethod::PATCH,
        EndpointType::Config,
        [this](UpdateTelegramBotConfigRequest &request) -> void
        {
            TelegramBotConfig telegramBotConfig = config.getConfig<TelegramBotConfig>();
            fromOptional(request.token, telegramBotConfig.token);
            fromOptional(request.limitMessage, telegramBotConfig.limitMessage);
            fromOptional(request.periodUpdate, telegramBotConfig.periodUpdate);

            config.updateConfig(telegramBotConfig);
            applyConfigTimer.start();
        });

    server.registerEndpoint<void, api::SuccessResponse<GetTelegramBotConfigResponse>>(
        "/api/v1/config/telegrambot",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<GetTelegramBotConfigResponse>
        {
            const auto &telegramBotConfig = config.getConfig<TelegramBotConfig>();
            return api::SuccessResponse<GetTelegramBotConfigResponse>(
                200,
                GetTelegramBotConfigResponse(
                    telegramBotConfig.token,
                    telegramBotConfig.limitMessage,
                    telegramBotConfig.periodUpdate,
                    ModelBaseResponse()));
        });

    server.registerEndpoint<void, void>(
        "/api/v1/config/telegrambot",
        HTTPMethod::DELETE,
        EndpointType::Config,
        [this]()
        {
            config.resetConfig<TelegramBotConfig>();
            applyConfigTimer.start();
        });

    server.registerEndpoint<UpdateAppConfigRequest, void>(
        "/api/v1/config/app",
        HTTPMethod::PATCH,
        EndpointType::Config,
        [this](UpdateAppConfigRequest &request) -> void
        {
            AppConfig appConfig = config.getConfig<AppConfig>();
            fromOptional(request.wifiReconnectPeriodMs, appConfig.wifiReconnectPeriodMs);
            fromOptional(request.applyConfigTimeoutMs, appConfig.applyConfigTimeoutMs);
            fromOptional(request.saveConfigTimeoutMs, appConfig.saveConfigTimeoutMs);
            fromOptional(request.configInactivityTimeoutMs, appConfig.configInactivityTimeoutMs);
            fromOptional(request.configFirstVisitTimeoutMs, appConfig.configFirstVisitTimeoutMs);

            config.updateConfig(appConfig);
            applyConfigTimer.start();
        });

    server.registerEndpoint<void, api::SuccessResponse<GetAppConfigResponse>>(
        "/api/v1/config/app",
        HTTPMethod::GET,
        EndpointType::Config,
        [this]() -> api::SuccessResponse<GetAppConfigResponse>
        {
            const auto &appConfig = config.getConfig<AppConfig>();
            return api::SuccessResponse<GetAppConfigResponse>(
                200,
                GetAppConfigResponse(
                    appConfig.wifiReconnectPeriodMs,
                    appConfig.applyConfigTimeoutMs,
                    appConfig.saveConfigTimeoutMs,
                    appConfig.configInactivityTimeoutMs,
                    appConfig.configFirstVisitTimeoutMs,
                    appConfig.buttonPin,
                    ModelBaseResponse()));
        });

    server.registerEndpoint<void, void>(
        "/api/v1/config/app",
        HTTPMethod::DELETE,
        EndpointType::Config,
        [this]()
        {
            config.resetConfig<AppConfig>();
            applyConfigTimer.start();
        });
    
    server.registerEndpoint<void, void>(
        "/api/v1/config",
        HTTPMethod::POST,
        EndpointType::Config,
        [this]()
        {
            saveConfigTimer.start();
        });
}