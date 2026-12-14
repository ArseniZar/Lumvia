#include "NetworkManager.h"

NetworkManager &NetworkManager::init(Logger &logger)
{
    static NetworkManager instance(logger);
    return instance;
}

NetworkManager::NetworkManager(Logger &logger)
    : logger(logger),
      dnsServer(),
      apSsid(F(AP_SSID)),
      apPassword(F(AP_PASS)),
      ssid(F("")),
      password(F("")),
      attemptSsid(F(WIFI_ATTEMPT_SSID)),
      attemptPassword(F(WIFI_ATTEMPT_PASS)),
      mdnsName(F(MDNS_NAME)),
      wifiConnectionTimeoutMs(WIFI_CONNECTION_TIMEOUT_MS),
      onGotIpHandlers{},
      onDisconnectedHandlers{},
      connectedAsyncPending(false),
      connectedAsyncCallback(nullptr)
{
}

ConnState NetworkManager::getStatusWifi() const
{
    switch (wifi_station_get_connect_status())
    {
    case STATION_GOT_IP:
        return ConnState::WL_CONNECTED;
    case STATION_CONNECTING:
        return ConnState::WL_CONNECTING;
    case STATION_WRONG_PASSWORD:
        return ConnState::WL_WRONG_PASSWORD;
    case STATION_NO_AP_FOUND:
        return ConnState::WL_NO_SSID_AVAIL;
    case STATION_CONNECT_FAIL:
        return ConnState::WL_CONNECT_FAILED;
    case STATION_IDLE:
        return ConnState::WL_IDLE_STATUS;
    default:
        return ConnState::WL_DISCONNECTED;
    }
}

bool NetworkManager::isWifiConnected() const
{
    return getStatusWifi() == ConnState::WL_CONNECTED;
}

bool NetworkManager::isWifiConnecting() const
{
    return getStatusWifi() == ConnState::WL_CONNECTING;
}

ScanState NetworkManager::getStatusScan() const
{
    int result = WiFi.scanComplete();

    if (result >= 0)
    {
        return ScanState::COMPLETED;
    }

    return static_cast<ScanState>(result);
}

bool NetworkManager::begin()
{
    WiFi.setAutoReconnect(false);
    WiFi.setAutoConnect(false);

    logger.log(LOG_INFO, F("(NetworkManager::begin) Starting Network Manager..."));

    if (attemptConnection())
    {
        logger.log(LOG_INFO, F("(NetworkManager::begin) Network Manager started successfully"));
        return true;
    }

    logger.log(LOG_WARN, F("(NetworkManager::begin) Failed to connect to Wi-Fi network"));

    return false;
}

void NetworkManager::tick()
{
    if (MDNS.isRunning())
    {
        MDNS.update();
    }

    if (dnsServer.isForwarding())
    {
        dnsServer.processNextRequest();
    }

    if (connectedAsyncPending)
    {
        connectedAsyncPending = false;

        if (connectedAsyncCallback)
            connectedAsyncCallback();
    }
}

void NetworkManager::onConnectedAsync(std::function<void()> callback)
{
    connectedAsyncCallback = std::move(callback);
}

// bool NetworkManager::startCaptivePortal()
// {
//     logger.log(LOG_DEBUG, F("(NetworkManager::startCaptivePortal) Starting Captive Portal network (DNS)..."));

//     if (!startDNS())
//     {
//         logger.log(LOG_ERROR, F("(NetworkManager::startCaptivePortal) Failed to start DNS server for Captive Portal"));
//         return false;
//     }

//     logger.log(LOG_INFO, F("(NetworkManager::startCaptivePortal) Captive Portal network started successfully (DNS)"));

//     return true;
// }

// bool NetworkManager::stopCaptivePortal()
// {
//     logger.log(LOG_DEBUG, F("(NetworkManager::stopCaptivePortal) Stopping Captive Portal network (DNS)..."));

//     bool dnsStopped = stopDNS();

//     if (dnsStopped)
//     {
//         logger.log(LOG_INFO, F("(NetworkManager::stopCaptivePortal) Captive Portal network stopped successfully (DNS)"));
//         return true;
//     }

//     if (!dnsStopped)
//     {
//         logger.log(LOG_WARN, F("(NetworkManager::stopCaptivePortal) Failed to stop DNS server for Captive Portal"));
//     }
//     return false;
// }

void NetworkManager::configureWifiPerformance()
{
    bool sleepModeSet = WiFi.setSleepMode(WIFI_NONE_SLEEP, 50);
    logger.log(sleepModeSet ? LOG_DEBUG : LOG_WARN, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::configureWifiPerformance) Wi-Fi sleep mode "));
                buf.add(sleepModeSet ? F("set") : F("failed to set"));
                buf.add(F(", mode: 'WIFI_NONE_SLEEP', delay: '50' ms"));
                return buf; });

    WiFi.setOutputPower(20.5f);
    logger.log(LOG_DEBUG, F("(NetworkManager::configureWifiPerformance) Wi-Fi output power set, power: '20.5' dBm"));
}

bool NetworkManager::attemptConnection()
{
    return attemptConnection(attemptSsid.c_str(), attemptPassword.c_str());
}

bool NetworkManager::attemptConnection(const char *newSsid, const char *newPassword)
{
    for (int i = 0; i < MAX_WIFI_HANDLER; i++)
    {
        onGotIpHandlers[i] = nullptr;
        onDisconnectedHandlers[i] = nullptr;
    }

    if (strcmp(newSsid, attemptSsid.c_str()) != 0) // была проблема самаприсваивания
    {
        attemptSsid = newSsid;
    }

    if (strcmp(newPassword, attemptPassword.c_str()) != 0)
    {
        attemptPassword = newPassword;
    }

    if (!tryConnectWifi(attemptSsid, attemptPassword))
    {
        attemptSsid = F("");
        attemptPassword = F("");
        return false;
    }

    ssid = attemptSsid;
    password = attemptPassword;
    attemptSsid = F("");
    attemptPassword = F("");
    return true;
}

bool NetworkManager::attemptConnectionAsync()
{
    return attemptConnectionAsync(attemptSsid.c_str(), attemptPassword.c_str());
}

bool NetworkManager::attemptConnectionAsync(const char *newSsid, const char *newPassword)
{
    for (int i = 0; i < MAX_WIFI_HANDLER; i++)
    {
        onGotIpHandlers[i] = nullptr;
        onDisconnectedHandlers[i] = nullptr;
    }

    if (strcmp(newSsid, attemptSsid.c_str()) != 0)
    {
        attemptSsid = newSsid;
    }

    if (strcmp(newPassword, attemptPassword.c_str()) != 0)
    {
        attemptPassword = newPassword;
    }

    if (!tryConnectWifiAsync(attemptSsid, attemptPassword))
    {
        attemptSsid = F("");
        attemptPassword = F("");
        return false;
    }

    onGotIpHandlers[1] = WiFi.onStationModeGotIP([this](const WiFiEventStationModeGotIP &event)
                                                 {
        this->ssid = this->attemptSsid;
        this->password = this->attemptPassword;
        this->attemptSsid = F("");
        this->attemptPassword = F("");
        this->connectedAsyncPending = true;
        this->onGotIpHandlers[1] = nullptr; 
        this->onDisconnectedHandlers[1] = nullptr; });

    onDisconnectedHandlers[1] = WiFi.onStationModeDisconnected([this](const WiFiEventStationModeDisconnected &event)
                                                               {
        this->attemptSsid = F("");
        this->attemptPassword = F("");
        this->onGotIpHandlers[1] = nullptr;
        this->onDisconnectedHandlers[1] = nullptr; });

    return true;
}

void NetworkManager::applyConfig(const NetworkConfig &config)
{
    if (wifiConnectionTimeoutMs != config.wifiConnectionTimeoutMs)
    {
        setWifiConnectionTimeout(config.wifiConnectionTimeoutMs);
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Updated: wifiConnectionTimeoutMs"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Unchanged: wifiConnectionTimeoutMs"));
    }

    if (apSsid != config.apSsid || apPassword != config.apPassword)
    {
        setAPConfig(config.apSsid, config.apPassword);
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Updated: apSsid, apPassword"));

        if (WiFi.getMode() == WIFI_AP || WiFi.getMode() == WIFI_AP_STA)
        {
            startAP();
        }
    }
    else
    {
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Unchanged: apSsid, apPassword"));
    }

    if (mdnsName != config.mdnsName)
    {
        setMdnsName(config.mdnsName);
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Updated: mdnsName"));
        if (MDNS.isRunning())
        {
            startMDNS();
        }
    }
    else
    {
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Unchanged: mdnsName"));
    }
}

void NetworkManager::applyConfig(const NetworkWifiConfig &config)
{
    bool ssidChanged = (ssid != config.ssid) && (attemptSsid != config.ssid);
    bool passwordChanged = (password != config.password) && (attemptPassword != config.password);

    if (ssidChanged || passwordChanged)
    {
        setAttemptWifiConfig(config.ssid, config.password);
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Updated: ssid, password"));

        if (WiFi.getMode() == WIFI_STA || WiFi.getMode() == WIFI_AP_STA)
        {
            attemptConnectionAsync();
        }
    }
    else
    {
        logger.log(LOG_DEBUG, F("(NetworkManager::applyConfig) Unchanged: ssid, password"));
    }
}

void NetworkManager::setAttemptWifiConfig(const char *ssid, const char *password)
{
    this->attemptSsid = ssid;
    this->attemptPassword = password;
}

void NetworkManager::setAPConfig(const char *apSsid, const char *apPassword)
{
    this->apSsid = apSsid;
    this->apPassword = apPassword;
}

bool NetworkManager::isRunningAP() const
{
    return WiFi.getMode() == WIFI_AP || WiFi.getMode() == WIFI_AP_STA;
}

bool NetworkManager::startAP()
{
    return startAP(apSsid, apPassword);
}

bool NetworkManager::startAP(const String32 &apSsid, const StringN<63> &apPassword)
{
    logger.log(LOG_DEBUG, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startAP) Starting Wi-Fi Access Point, ssid: '"));
                buf.add(apSsid);
                buf.add(F("'"));
                return buf; });

    if (WiFi.getMode() == WIFI_AP || WiFi.getMode() == WIFI_AP_STA)
    {
        logger.log(LOG_WARN, F("(NetworkManager::startAP) Wi-Fi Access Point is already running, restarting with new SSID and password"));
        WiFi.softAPdisconnect(true);
    }

    if (apSsid.length() == 0)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::startAP) Failed to start Access Point, SSID is empty"));
        return false;
    }

    WiFi.enableAP(true);

    bool phySet = WiFi.setPhyMode(WIFI_PHY_MODE_11G);
    logger.log(phySet ? LOG_DEBUG : LOG_WARN, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startAP) PHY mode "));
                buf.add(phySet ? F("set") : F("failed to set"));
                buf.add(F(", mode: 'WIFI_PHY_MODE_11G', delay: '50' ms"));
                return buf; });

    bool apStarted = WiFi.softAP(apSsid, apPassword, WiFi.channel());
    logger.log(apStarted ? LOG_INFO : LOG_ERROR, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startAP) Wi-Fi Access Point "));
                buf.add(apStarted ? F("started") : F("failed to start, check configuration"));
                return buf; });

    if (!apStarted)
        return false;

    IPAddress apIP = WiFi.softAPIP();
    bool ipValid = (apIP != IPAddress(0, 0, 0, 0));
    logger.log(ipValid ? LOG_INFO : LOG_ERROR, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startAP) AP IP address "));
                buf.add(ipValid ? F("is valid, ip: '") : F("is invalid after starting softAP"));
                if (ipValid) buf.add(apIP.toString().c_str()).add('\'');
                return buf; });

    if (!ipValid)
        return false;

    logger.log(LOG_INFO, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startAP) Access Point started, ssid: '"));
                buf.add(apSsid);
                buf.add(F("', password: '"));
                buf.add(apPassword);
                buf.add(F("', ip: '"));
                buf.add(apIP.toString().c_str());
                buf.add('\'');
                return buf; });

    return true;
}

void NetworkManager::setMdnsName(const char *mdnsName)
{
    this->mdnsName = mdnsName;
}

void NetworkManager::setWifiConnectionTimeout(uint32_t timeout)
{
    this->wifiConnectionTimeoutMs = timeout;
}

bool NetworkManager::stopMDNS()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::stopMDNS) Stopping mDNS responder..."));

    if (!MDNS.isRunning())
    {
        logger.log(LOG_INFO, F("(NetworkManager::stopMDNS) mDNS responder is not running"));
        return true;
    }

    bool status = MDNS.end();

    if (status)
    {
        logger.log(LOG_INFO, F("(NetworkManager::stopMDNS) mDNS responder stopped successfully"));
        return true;
    }

    logger.log(LOG_WARN, F("(NetworkManager::stopMDNS) Failed to stop mDNS responder"));

    return false;
}

bool NetworkManager::isRunnningMDNS() const
{
    return MDNS.isRunning();
}

bool NetworkManager::startMDNS()
{
    return startMDNS(mdnsName);
}

bool NetworkManager::startMDNS(const String32 &mdnsName)
{
    logger.log(LOG_DEBUG, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::startMDNS) Starting mDNS responder, name: '"));
                buf.add(mdnsName);
                buf.add('\'');
                return buf; });

    if (MDNS.isRunning())
    {
        logger.log(LOG_WARN, F("(NetworkManager::startMDNS) mDNS responder is already running, restarting with new name"));
        MDNS.end();
    }

    if (mdnsName.length() == 0)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::startMDNS) Failed to start mDNS responder, name is empty"));
        return false;
    }

    bool status = MDNS.begin(mdnsName);
    if (status)
    {
        logger.log(LOG_INFO, [&]() -> String128
                   { String128 buf; buf =  F("(NetworkManager::startMDNS) mDNS responder started successfully, name: '"); buf.add(mdnsName); buf.add('\''); return buf; });
        return true;
    }

    logger.log(LOG_ERROR, [&]() -> String128
               { String128 buf; buf =  F("(NetworkManager::startMDNS) Failed to start mDNS responder, name: '"); buf.add(mdnsName); buf.add('\''); return buf; });

    return false;
}

bool NetworkManager::stopAP()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::stopAP) Stopping Wi-Fi Access Point..."));

    if (WiFi.getMode() == WIFI_STA || WiFi.getMode() == WIFI_OFF)
    {
        logger.log(LOG_WARN, F("(NetworkManager::stopAP) Wi-Fi Access Point is already stopped"));
        return true;
    }

    bool status = WiFi.softAPdisconnect(true);

    if (status)
    {
        logger.log(LOG_INFO, F("(NetworkManager::stopAP) Wi-Fi Access Point stopped"));
        return true;
    }

    logger.log(LOG_ERROR, F("(NetworkManager::stopAP) Failed to stop Wi-Fi Access Point"));

    return false;
}

bool NetworkManager::isRunningDNS() const
{
    return const_cast<DNSServer &>(dnsServer).isForwarding();
}

bool NetworkManager::startDNS()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::startDNS) Starting DNS responder..."));

    if (dnsServer.isForwarding())
    {
        logger.log(LOG_WARN, F("(NetworkManager::startDNS) DNS responder is already running, restarting"));
        dnsServer.stop();
    }

    dnsServer.setErrorReplyCode(DNSReplyCode::NoError);
    dnsServer.setTTL(0);

    bool status = dnsServer.start(53, "*", WiFi.softAPIP(), WiFi.softAPIP());
    if (status)
    {
        logger.log(LOG_INFO, F("(NetworkManager::startDNS) DNS responder started successfully"));
        return true;
    }

    logger.log(LOG_ERROR, F("(NetworkManager::startDNS) Failed to start DNS responder"));

    return false;
}

bool NetworkManager::stopDNS()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::stopDNS) Stopping DNS responder..."));

    if (!dnsServer.isForwarding())
    {
        logger.log(LOG_WARN, F("(NetworkManager::stopDNS) DNS responder is not running"));
        return true;
    }

    dnsServer.stop();
    logger.log(LOG_INFO, F("(NetworkManager::stopDNS) DNS responder stopped"));
    return true;
}

std::vector<WifiNetwork> NetworkManager::scanWifiNetworks()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::scanWifiNetworks) Starting Wi-Fi scan..."));

    // const WiFiMode_t previousMode = WiFi.getMode();
    // int networksFound = WiFi.scanNetworks();

    // if (previousMode != WIFI_STA && previousMode != WIFI_AP_STA)
    // {
    //     WiFi.disconnect(true, false);
    // }

    int networksFound = WiFi.scanNetworks();

    if (static_cast<ScanState>(networksFound) == ScanState::FAILED)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::scanWifiNetworks) Wi-Fi scan failed"));
        return {};
    }

    if (networksFound == 0)
    {
        logger.log(LOG_INFO, F("(NetworkManager::scanWifiNetworks) Wi-Fi scan completed, no networks found"));
        return {};
    }

    logger.log(LOG_INFO, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::scanWifiNetworks) Wi-Fi scan completed, networksFound: '"));
                buf.add(networksFound);
                buf.add(F("'"));
                return buf; });

    std::vector<WifiNetwork> networks;
    networks.reserve(networksFound);

    for (int i = 0; i < networksFound; i++)
    {
        WifiNetwork newNetwork(
            WiFi.SSID(i).c_str(),
            "",
            WiFi.RSSI(i),
            WiFi.encryptionType(i),
            WiFi.channel(i),
            WiFi.BSSIDstr(i).c_str(),
            WiFi.isHidden(i));

        networks.push_back(std::move(newNetwork));

        logger.log(LOG_DEBUG, [&i, &networks]() -> String128
                   {
                    String128 buf;
                    buf.add(F("(NetworkManager::scanWifiNetworks) Network found, ssid: '"));
                    buf.add(networks[i].ssid);
                    buf.add(F("', rssi: '"));
                    buf.add(networks[i].rssi);
                    buf.add(F("' dBm, encryptionType: '"));
                    buf.add(networks[i].encryptionType);
                    buf.add(F("', channel: '"));
                    buf.add(networks[i].channel);
                    buf.add(F("', bssid: '"));
                    buf.add(networks[i].bssid);
                    buf.add(F("', hidden: '"));
                    buf.add(networks[i].hidden ? F("true") : F("false"));
                    buf.add('\'');
                    return buf; });
    }

    // WiFi.scanDelete(); TODO: если что вернуть
    return networks;
}

bool NetworkManager::scanWifiNetworksAsync()
{
    logger.log(LOG_DEBUG, F("(NetworkManager::scanWifiNetworksAsync) Starting asynchronous Wi-Fi scan..."));

    // const WiFiMode_t previousMode = WiFi.getMode();

    // WiFi.scanNetworksAsync([this, previousMode](int networksFound)
    //                        {
    //     if (previousMode != WIFI_STA && previousMode != WIFI_AP_STA)
    //     {
    //          WiFi.enableSTA(false);
    //         // WiFi.disconnect(true, false);
    //     } });

    WiFi.scanNetworksAsync([](int _) {});

    if (static_cast<ScanState>(WiFi.scanComplete()) == ScanState::RUNNING)
    {
        logger.log(LOG_INFO, F("(NetworkManager::scanWifiNetworksAsync) Asynchronous Wi-Fi scan started"));
        return true;
    }

    if (static_cast<ScanState>(WiFi.scanComplete()) == ScanState::FAILED)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::scanWifiNetworksAsync) Failed to start asynchronous Wi-Fi scan"));
        return false;
    }

    logger.log(LOG_WARN, F("(NetworkManager::scanWifiNetworksAsync) Asynchronous Wi-Fi scan did not start, unknown error"));
    return false;
}

std::vector<WifiNetwork> NetworkManager::getScanWifiNetworksAsyncResults()
{
    int networksFound = WiFi.scanComplete();

    if (static_cast<ScanState>(networksFound) == ScanState::RUNNING)
    {
        logger.log(LOG_INFO, F("(NetworkManager::getScanWifiNetworksAsyncResults) Asynchronous Wi-Fi scan is still running"));
        return {};
    }

    if (static_cast<ScanState>(networksFound) == ScanState::FAILED)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::getScanWifiNetworksAsyncResults) Asynchronous Wi-Fi scan failed"));
        return {};
    }

    if (networksFound == 0)
    {
        logger.log(LOG_INFO, F("(NetworkManager::getScanWifiNetworksAsyncResults) Asynchronous Wi-Fi scan completed, no networks found"));
        return {};
    }

    logger.log(LOG_INFO, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::getScanWifiNetworksAsyncResults) Asynchronous Wi-Fi scan completed, networksFound: '"));
                buf.add(networksFound);
                buf.add(F("'"));
                return buf; });

    std::vector<WifiNetwork> networks;
    networks.reserve(networksFound);

    for (int i = 0; i < networksFound; i++)
    {
        WifiNetwork newNetwork(
            WiFi.SSID(i).c_str(),
            "",
            WiFi.RSSI(i),
            WiFi.encryptionType(i),
            WiFi.channel(i),
            WiFi.BSSIDstr(i).c_str(),
            WiFi.isHidden(i));

        networks.push_back(std::move(newNetwork));

        logger.log(LOG_DEBUG, [&i, &networks]() -> String128
                   {
                    String128 buf;
                    buf.add(F("(NetworkManager::getScanWifiNetworksAsyncResults) Network found, ssid: '"));
                    buf.add(networks[i].ssid);
                    buf.add(F("', rssi: '"));
                    buf.add(networks[i].rssi);
                    buf.add(F("' dBm, encryptionType: '"));
                    buf.add(networks[i].encryptionType);
                    buf.add(F("', channel: '"));
                    buf.add(networks[i].channel);
                    buf.add(F("', bssid: '"));
                    buf.add(networks[i].bssid);
                    buf.add(F("', hidden: '"));
                    buf.add(networks[i].hidden ? F("true") : F("false"));
                    buf.add('\'');
                    return buf; });
    }
    // WiFi.scanDelete(); TODO: если что вернуть
    return networks;
}

MacAddress NetworkManager::getMacAddress() const
{
    return MacAddress(WiFi.macAddress().c_str());
}

IPAddress NetworkManager::getAPIpAddress() const
{
    return WiFi.softAPIP();
}

const char *NetworkManager::getSsid() const
{
    return ssid;
}

const char *NetworkManager::getPass() const
{
    return password;
}

const char *NetworkManager::getMdnsName() const
{
    return mdnsName;
}

uint32_t NetworkManager::getWifiConnectionTimeout() const
{
    return wifiConnectionTimeoutMs;
}

bool NetworkManager::tryConnectWifi(const String32 &ssid, const String64 &password)
{
    logger.log(LOG_DEBUG, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::tryConnectWifi) Connecting to Wi-Fi network, ssid: '"));
                buf.add(ssid);
                buf.add(F("', password: '"));
                buf.add(password);
                buf.add(F("'"));
                return buf; });

    if (getStatusWifi() == ConnState::WL_CONNECTED)
    {
        logger.log(LOG_WARN, F("(NetworkManager::tryConnectWifi) Wi-Fi is already connected, restarting with new SSID and password"));
        WiFi.disconnect(false, true); // TODO не выключаем режим STA
    }

    if (ssid.length() == 0)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::tryConnectWifi) Failed to connect to Wi-Fi network, SSID is empty"));
        return false;
    }

    WiFi.begin(ssid, password);
    const uint32_t startTime = millis();

    while (getStatusWifi() != ConnState::WL_CONNECTED && millis() - startTime < wifiConnectionTimeoutMs)
    {
        logger.log(LOG_DEBUG, F("(NetworkManager::tryConnectWifi) Connecting to Wi-Fi..."));
        delay(500);
    }

    if (getStatusWifi() == ConnState::WL_CONNECTED)
    {
        logger.log(LOG_INFO, [&]() -> String128
                   {
                    String128 buf;
                    buf.add(F("(NetworkManager::tryConnectWifi) Connected to Wi-Fi network, ssid: '"));
                    buf.add(ssid);
                    buf.add(F("', ip: '"));
                    buf.add(WiFi.localIP().toString().c_str());
                    buf.add('\'');
                    return buf; });

        configureWifiPerformance();
        return true;
    }
    else
    {
        logger.log(LOG_ERROR, [&]() -> String128
                   {
                    String128 buf;
                    buf.add(F("(NetworkManager::tryConnectWifi) Failed to connect to Wi-Fi network, ssid: '"));
                    buf.add(ssid);
                    buf.add(F("'"));
                    return buf; });

        WiFi.disconnect(false, true); // TODO не выключаем режим STA
        return false;
    }
}

bool NetworkManager::tryConnectWifiAsync(const String32 &ssid, const String64 &password)
{
    logger.log(LOG_INFO, [&]() -> String128
               {
                String128 buf;
                buf.add(F("(NetworkManager::tryConnectWifiAsync) Connecting to Wi-Fi network, ssid: '"));
                buf.add(ssid);
                buf.add(F("', password: '"));
                buf.add(password);
                buf.add(F("'"));
                return buf; });

    if (getStatusWifi() == ConnState::WL_CONNECTED)
    {
        logger.log(LOG_WARN, F("(NetworkManager::tryConnectWifiAsync) Wi-Fi is already connected, restarting with new SSID and password"));
        WiFi.disconnect(false, true); // TODO не выключаем режим STA
    }

    if (ssid.length() == 0)
    {
        logger.log(LOG_ERROR, F("(NetworkManager::tryConnectWifiAsync) Failed to connect to Wi-Fi network, SSID is empty"));
        return false;
    }

    WiFi.begin(ssid, password);

    logger.log(LOG_INFO, F("(NetworkManager::tryConnectWifiAsync) Asynchronous connection started"));

    onGotIpHandlers[0] = WiFi.onStationModeGotIP([this, ssid](const WiFiEventStationModeGotIP &event)
                                                 {
        logger.log(LOG_INFO, [&]() -> String128
                   {
                    String128 buf;
                    buf.add(F("(NetworkManager::tryConnectWifiAsync) Connected to Wi-Fi network, ssid: '"));
                    buf.add(ssid);
                    buf.add(F("', ip: '"));
                    buf.add(WiFi.localIP().toString().c_str());
                    buf.add('\'');
                    return buf; });

        configureWifiPerformance();
        this->onGotIpHandlers[0] = nullptr; 
        this->onDisconnectedHandlers[0] = nullptr; });

    onDisconnectedHandlers[0] = WiFi.onStationModeDisconnected([this, ssid](const WiFiEventStationModeDisconnected &event)
                                                               {
        logger.log(LOG_ERROR, [&]() -> String128 {
            String128 buf;
            buf.add(F("(NetworkManager::tryConnectWifiAsync) Failed to connect to Wi-Fi network, ssid: '"));
            buf.add(ssid);
            buf.add(F("', reason: '"));
            buf.add(event.reason);
            buf.add('\'');
            return buf;
        });

        WiFi.disconnect(false, true); //TODO не выключаем режим STA Говорят что это распротранненая пробелма с торможения точки AP так как STA про прыгает по роутерам првоерить в случае если данные о сети введены не пралиьно
        this->onGotIpHandlers[0] = nullptr;
        this->onDisconnectedHandlers[0] = nullptr; });

    return true;
}
