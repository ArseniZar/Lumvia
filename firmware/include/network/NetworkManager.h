#pragma once
#ifndef NETWORK_MANAGER_H
#define NETWORK_MANAGER_H

#include <ESP8266WiFi.h>
#include <ESP8266mDNS.h>
#include <DNSServer.h>
#include <Arduino.h>
#include <StringN.h>
#include <vector>

#include "Logger.h"
#include "MacAddress.h"
#include "WifiState.h"
#include "WifiNetwork.h"
#include "NetworkConfigModels.h"

#ifndef WIFI_ATTEMPT_SSID
#define WIFI_ATTEMPT_SSID ""
#endif

#ifndef WIFI_ATTEMPT_PASS
#define WIFI_ATTEMPT_PASS ""
#endif

#ifndef AP_SSID
#define AP_SSID "SmartHome"
#endif

#ifndef AP_PASS
#define AP_PASS "12345678"
#endif

#ifndef MDNS_NAME
#define MDNS_NAME "smarthome"
#endif

#ifndef WIFI_CONNECTION_TIMEOUT_MS
#define WIFI_CONNECTION_TIMEOUT_MS 10000
#endif

class NetworkManager
{
public:
    bool begin();
    void tick();
    static NetworkManager &init(Logger &logger);

    bool attemptConnection();
    bool attemptConnection(const char *newSsid, const char *newPassword);
    bool attemptConnectionAsync();
    bool attemptConnectionAsync(const char *newSsid, const char *newPassword);

    bool scanWifiNetworksAsync();
    std::vector<WifiNetwork> scanWifiNetworks();
    std::vector<WifiNetwork> getScanWifiNetworksAsyncResults();
    
    // bool startCaptivePortal();
    // bool stopCaptivePortal();
    bool stopMDNS();
    bool startMDNS();
    bool stopAP();
    bool startAP();
    bool startDNS();
    bool stopDNS();
    bool isRunningDNS() const;
    bool isRunningAP() const;
    bool isRunnningMDNS() const;
    

    void setAttemptWifiConfig(const char *ssid, const char *password);
    void setAPConfig(const char *apSsid, const char *apPassword);
    void setMdnsName(const char *mdnsName);
    void setWifiConnectionTimeout(uint32_t timeout);
    void applyConfig(const NetworkConfig &config);
    void applyConfig(const NetworkWifiConfig &config);
    void onConnectedAsync(std::function<void()> callback);

    uint32_t getWifiConnectionTimeout() const;
    MacAddress getMacAddress() const;
    IPAddress getAPIpAddress() const;
    const char *getSsid() const;
    const char *getPass() const;
    const char *getMdnsName() const;
    ConnState getStatusWifi() const;
    ScanState getStatusScan() const;
    bool isWifiConnected() const;
    bool isWifiConnecting() const;

private:
    NetworkManager(Logger &logger);

    Logger &logger;
    DNSServer dnsServer;

    String32 apSsid;
    StringN<63> apPassword;

    String32 ssid;
    String64 password;

    String32 attemptSsid;
    String64 attemptPassword;

    String32 mdnsName;

    uint32_t wifiConnectionTimeoutMs;

    static constexpr uint8_t MAX_WIFI_HANDLER = 2;
    WiFiEventHandler onGotIpHandlers[MAX_WIFI_HANDLER];
    WiFiEventHandler onDisconnectedHandlers[MAX_WIFI_HANDLER];

    // Set in the GotIP handler (SYS context), the callback runs from tick() in loop()
    volatile bool connectedAsyncPending;
    std::function<void()> connectedAsyncCallback;

    void configureWifiPerformance();

    bool startMDNS(const String32 &mdnsName);
    bool startAP(const String32 &apSsid, const StringN<63> &apPassword);

    bool tryConnectWifi(const String32 &ssid, const String64 &password);
    bool tryConnectWifiAsync(const String32 &ssid, const String64 &password);
};

#endif // NETWORK_MANAGER_H
