#include "App.h"

App::App() : logger(Logger::init()),
             config(ConfigManager<DeviceLedConfigPair, NetworkConfigPair, NetworkWifiConfigPair, TelegramBotConfigPair, WebServerConfigPair, AppConfigPair>::init(logger)),
             network(NetworkManager::init(logger)),
             server(WebServer::init(logger, config.getConfig<WebServerConfig>().port)),
             mac(network.getMacAddress()),
             bot(TelegramBot::init(logger, mac)),
             firmware(FirmwareUpdater::init(logger)),
             device(logger, mac, config.getConfig<DeviceLedConfig>().pin, config.getConfig<DeviceLedConfig>().countLed),
             modes(logger),

             wifiReconnectTimer(WIFI_RECONNECT_PERIOD_MS, false, GTMode::Interval),
             configInactivityTimeoutMs(CONFIG_INACTIVITY_TIMEOUT_MS),
             configFirstVisitTimeoutMs(CONFIG_FIRST_VISIT_TIMEOUT_MS),
             applyPending(false),
             restartPending(false),

             button(logger, config.getConfig<AppConfig>().buttonPin)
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

#ifdef DEV
    config.reset();
#endif

    registerButton();
    button.begin();

    device.applyConfig(config.getConfig<DeviceLedConfig>());
    device.begin();

    server.applyConfig(config.getConfig<WebServerConfig>());
    registerEndpoints();
    server.begin();

    network.applyConfig(config.getConfig<NetworkConfig>());
    network.applyConfig(config.getConfig<NetworkWifiConfig>());
    registerNetwork();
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
#ifdef HAS_BUTTON
    modes.start(AppMode::WORK);
#else
    modes.start(AppMode::CONFIG);
#endif
}

void App::update()
{
    network.tick();
    server.tick();
    button.tick();
    modes.tick();

    if (applyPending)
    {
        device.applyConfig(config.getConfig<DeviceLedConfig>());
        server.applyConfig(config.getConfig<WebServerConfig>());
        bot.applyConfig(config.getConfig<TelegramBotConfig>());
        network.applyConfig(config.getConfig<NetworkConfig>());
        this->applyConfig(config.getConfig<AppConfig>());
        config.save();
        applyPending = false;
    }

    if (restartPending)
    {
        delay(500);
        ESP.restart();
        restartPending = false;
    }
}

void App::registerButton()
{
    button.onPowerOnHold([this]()
                         {
                             logger.log(LOG_WARN, F("(App::registerButton) Factory reset by button"));
                             config.reset();
                             config.save(); });
}

void App::registerNetwork()
{
    network.onConnectedAsync([this]()
                             {
                                 const auto &currentConfig = config.getConfig<NetworkWifiConfig>();
                                 const bool ssidChanged = (strcmp(network.getSsid(), currentConfig.ssid.c_str()) != 0);
                                 const bool passChanged = (strcmp(network.getPass(), currentConfig.password.c_str()) != 0);

                                 if (ssidChanged || passChanged)
                                 {
                                     auto wifiConfig = currentConfig;
                                     wifiConfig.ssid = network.getSsid();
                                     wifiConfig.password = network.getPass();
                                     config.updateConfig(wifiConfig);
                                     config.saveConfig<NetworkWifiConfig>();
                                 } });
}

void App::registerModes()
{
    modes.onEnter(AppMode::CONFIG, [this]()
                  {
                      logger.log(LOG_INFO, F("(App::registerModes) Entering CONFIG mode"));
                      network.startAP();
                      network.startDNS();
                      server.startCaptivePortal();
                      wifiReconnectTimer.start(); });

    modes.onTick(AppMode::CONFIG, [this]()
                 {
                     if (!network.isWifiConnected() && !network.isWifiConnecting() && !isUserActive() && wifiReconnectTimer.tick())
                     {
                         const auto &wifiConfig = config.getConfig<NetworkWifiConfig>();
                         network.attemptConnectionAsync(wifiConfig.ssid, wifiConfig.password);
                     } });

    modes.onExit(AppMode::CONFIG, [this]()
                 {
                     logger.log(LOG_INFO, F("(App::registerModes) Leaving CONFIG mode"));
                     server.stopCaptivePortal();
                     network.stopDNS();
                     network.stopAP();
                     wifiReconnectTimer.stop(); });

    modes.onTick(AppMode::WORK, [this]()
                 { bot.tick(); });

    modes.addTransition(AppMode::WORK, AppMode::CONFIG, [this]()
                        { return button.hold() || !network.isWifiConnected(); });

    modes.addTransition(AppMode::CONFIG, AppMode::WORK, [this]()
                        { return network.isWifiConnected() && !isUserActive(); });
}

bool App::isUserActive()
{
    const uint32_t sinceEntered = modes.getTimeInState();
    const uint32_t sinceHeartbeat = millis() - server.getLastHeartbeatTime();
    const uint32_t sinceFinish = millis() - server.getLastFinishTime();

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

    bot.registerCommand<api::NoContentRequest, api::SuccessResponse<GetInfoLedDeviceResponse>>(
        "scan",
        CommandType::Any,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetInfoLedDeviceResponse>
        {
            return api::SuccessResponse<GetInfoLedDeviceResponse>(
                200,
                GetInfoLedDeviceResponse(
                    device.getName(),
                    network.getMdnsName(),
                    ModelBaseResponse("scan", device.getMacAddress().getEUI48Str().c_str())));
        });

    bot.registerCommand<UpdateLedDeviceRequest, api::NoContentResponse>(
        "update",
        CommandType::Any,
        [this](UpdateLedDeviceRequest &request) -> api::NoContentResponse
        {
            device.setColor(request.color);
            device.setPower(request.status);
            return api::NoContentResponse();
        });

    bot.registerCommand<UpdateNameLedDeviceRequest, api::SuccessResponse<GetInfoLedDeviceResponse>>(
        "rename",
        CommandType::Unicast,
        [this](UpdateNameLedDeviceRequest &request) -> api::SuccessResponse<GetInfoLedDeviceResponse>
        {
            DeviceLedConfig deviceLedConfig = config.getConfig<DeviceLedConfig>();
            deviceLedConfig.deviceName = request.name;

            config.updateConfig(deviceLedConfig);
            applyPending = true;

            return api::SuccessResponse<GetInfoLedDeviceResponse>(
                200,
                GetInfoLedDeviceResponse(
                    deviceLedConfig.deviceName.c_str(),
                    network.getMdnsName(),
                    ModelBaseResponse("rename", device.getMacAddress().getEUI48Str().c_str())));
        });

    bot.registerCommand<api::NoContentRequest, api::SuccessResponse<GetStateLedDeviceResponse>>(
        "state",
        CommandType::Any,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetStateLedDeviceResponse>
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

    server.registerEndpoint<StreamReader, std::variant<api::NoContentResponse, api::ErrorResponse>>(
        "/api/v1/firmware",
        HTTPMethod::POST,
        EndpointType::CaptivePortal,
        [this](StreamReader &body) -> std::variant<api::NoContentResponse, api::ErrorResponse>
        {
            switch (firmware.update(body))
            {
            case FirmwareUpdateResult::Completed:
                restartPending = true;
                return api::NoContentResponse();
            case FirmwareUpdateResult::TooLarge:
                return api::ErrorResponse(413, F("Firmware is too large"));
            case FirmwareUpdateResult::PrepareFailed:
                return api::ErrorResponse(500, F("Failed to prepare flash for firmware update"));
            case FirmwareUpdateResult::InvalidFirmware:
                return api::ErrorResponse(400, F("Invalid firmware file"));
            case FirmwareUpdateResult::Incomplete:
                return api::ErrorResponse(400, F("Incomplete firmware upload"));
            case FirmwareUpdateResult::WriteFailed:
                return api::ErrorResponse(500, F("Failed to write firmware to flash"));
            }
            return api::ErrorResponse(500, F("Unknown firmware update result"));
        });

    server.registerEndpoint<api::NoContentRequest, api::SuccessResponse<ScanWifiNetworkStartedResponse>>(
        "/api/v1/network/scan",
        HTTPMethod::POST,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::SuccessResponse<ScanWifiNetworkStartedResponse>
        {
            return api::SuccessResponse<ScanWifiNetworkStartedResponse>(
                200,
                ScanWifiNetworkStartedResponse(network.scanWifiNetworksAsync(), ModelBaseResponse()));
        });

    server.registerEndpoint<api::NoContentRequest, std::variant<api::SuccessResponse<ScanWifiNetworkResponse>, api::SuccessResponse<GetScanStatusResponse>>>(
        "/api/v1/network/scan",
        HTTPMethod::GET,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> std::variant<api::SuccessResponse<ScanWifiNetworkResponse>, api::SuccessResponse<GetScanStatusResponse>>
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
        EndpointType::CaptivePortal,
        [this](ConnectWifiNetworkRequest &request) -> api::SuccessResponse<ConnectWifiNetworkStartedResponse>
        {
            return api::SuccessResponse<ConnectWifiNetworkStartedResponse>(
                200,
                ConnectWifiNetworkStartedResponse(
                    network.attemptConnectionAsync(request.ssid.c_str(), request.password.c_str()),
                    ModelBaseResponse()));
        });

    server.registerEndpoint<api::NoContentRequest, api::SuccessResponse<GetWifiStatusResponse>>(
        "/api/v1/network/connect",
        HTTPMethod::GET,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetWifiStatusResponse>
        {
            return api::SuccessResponse<GetWifiStatusResponse>(
                200,
                GetWifiStatusResponse(network.getStatusWifi(), ModelBaseResponse()));
        });

    server.registerEndpoint<UpdateNetworkConfigRequest, api::NoContentResponse>(
        "/api/v1/config/network",
        HTTPMethod::PATCH,
        EndpointType::CaptivePortal,
        [this](UpdateNetworkConfigRequest &request) -> api::NoContentResponse
        {
            NetworkConfig networkConfig = config.getConfig<NetworkConfig>();
            fromOptional(request.apSsid, networkConfig.apSsid);
            fromOptional(request.apPassword, networkConfig.apPassword);
            fromOptional(request.mdnsName, networkConfig.mdnsName);
            fromOptional(request.wifiConnectionTimeoutMs, networkConfig.wifiConnectionTimeoutMs);

            config.updateConfig(networkConfig);
            applyPending = true;
            return api::NoContentResponse();
        });

    server.registerEndpoint<api::NoContentRequest, api::SuccessResponse<GetNetworkConfigResponse>>(
        "/api/v1/config/network",
        HTTPMethod::GET,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetNetworkConfigResponse>
        {
            const auto &networkConfig = config.getConfig<NetworkConfig>();
            return api::SuccessResponse<GetNetworkConfigResponse>(
                200,
                GetNetworkConfigResponse(
                    config.getConfig<NetworkWifiConfig>().ssid,
                    networkConfig.apSsid,
                    networkConfig.mdnsName,
                    networkConfig.wifiConnectionTimeoutMs,
                    ModelBaseResponse()));
        });

    server.registerEndpoint<api::NoContentRequest, api::NoContentResponse>(
        "/api/v1/config/network",
        HTTPMethod::DELETE,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::NoContentResponse
        {
            config.resetConfig<NetworkConfig>();
            applyPending = true;
            return api::NoContentResponse();
        });

    server.registerEndpoint<UpdateDeviceLedConfigRequest, api::NoContentResponse>(
        "/api/v1/config/deviceled",
        HTTPMethod::PATCH,
        EndpointType::CaptivePortal,
        [this](UpdateDeviceLedConfigRequest &request) -> api::NoContentResponse
        {
            DeviceLedConfig deviceLedConfig = config.getConfig<DeviceLedConfig>();
            fromOptional(request.countLed, deviceLedConfig.countLed);
            fromOptional(request.deviceName, deviceLedConfig.deviceName);

            config.updateConfig(deviceLedConfig);
            applyPending = true;
            return api::NoContentResponse();
        });

    server.registerEndpoint<api::NoContentRequest, api::SuccessResponse<GetDeviceLedConfigResponse>>(
        "/api/v1/config/deviceled",
        HTTPMethod::GET,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetDeviceLedConfigResponse>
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

    server.registerEndpoint<api::NoContentRequest, api::NoContentResponse>(
        "/api/v1/config/deviceled",
        HTTPMethod::DELETE,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::NoContentResponse
        {
            config.resetConfig<DeviceLedConfig>();
            applyPending = true;
            return api::NoContentResponse();
        });

    server.registerEndpoint<UpdateTelegramBotConfigRequest, api::NoContentResponse>(
        "/api/v1/config/telegrambot",
        HTTPMethod::PATCH,
        EndpointType::CaptivePortal,
        [this](UpdateTelegramBotConfigRequest &request) -> api::NoContentResponse
        {
            TelegramBotConfig telegramBotConfig = config.getConfig<TelegramBotConfig>();
            fromOptional(request.token, telegramBotConfig.token);

            config.updateConfig(telegramBotConfig);
            applyPending = true;
            return api::NoContentResponse();
        });

    server.registerEndpoint<api::NoContentRequest, api::SuccessResponse<GetTelegramBotConfigResponse>>(
        "/api/v1/config/telegrambot",
        HTTPMethod::GET,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::SuccessResponse<GetTelegramBotConfigResponse>
        {
            return api::SuccessResponse<GetTelegramBotConfigResponse>(
                200,
                GetTelegramBotConfigResponse(ModelBaseResponse()));
        });

    server.registerEndpoint<api::NoContentRequest, api::NoContentResponse>(
        "/api/v1/config/telegrambot",
        HTTPMethod::DELETE,
        EndpointType::CaptivePortal,
        [this](api::NoContentRequest &) -> api::NoContentResponse
        {
            config.resetConfig<TelegramBotConfig>();
            applyPending = true;
            return api::NoContentResponse();
        });
}