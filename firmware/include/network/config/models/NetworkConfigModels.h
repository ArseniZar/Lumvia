#pragma once
#ifndef NETWORK_CONFIG_MODELS_H
#define NETWORK_CONFIG_MODELS_H

#include <Arduino.h>
#include <StringN.h>

struct NetworkRuntimeConfig;
struct NetworkWifiRuntimeConfig;

class NetworkConfig
{
public:
    String32 apSsid;
    StringN<63> apPassword;
    String32 mdnsName;
    uint32_t wifiConnectionTimeoutMs;

    static const NetworkConfig &defaultConfig(const char *apSsid,
                                              const char *apPassword,
                                              const char *mdnsName,
                                              uint32_t wifiConnectionTimeoutMs);

    static const NetworkConfig &fromDefault();
    static constexpr const char *TYPE_NAME = "NetworkConfig";

    NetworkConfig(const NetworkConfig &def);

    void operator=(const NetworkRuntimeConfig &config);
    void operator=(const NetworkConfig &config);
    bool operator==(const NetworkRuntimeConfig &config) const;

private:
    NetworkConfig(const char *apSsid, const char *apPassword,
                  const char *mdnsName,
                  uint32_t wifiConnectionTimeoutMs);

    static NetworkConfig *defaultInstance;
};

struct NetworkRuntimeConfig
{
    static constexpr const char *PATH = "/network";
    static constexpr uint8_t KEY = 'N';

    String32 apSsid;
    StringN<63> apPassword;
    String32 mdnsName;
    uint32_t wifiConnectionTimeoutMs = 0;
    NetworkRuntimeConfig() = default;
    NetworkRuntimeConfig(const NetworkConfig &config);
    void operator=(const NetworkConfig &config);
};

class NetworkWifiConfig
{
public:
    String32 ssid;
    String64 password;

    static const NetworkWifiConfig &defaultConfig(const char *ssid, const char *password);

    static const NetworkWifiConfig &fromDefault();
    static constexpr const char *TYPE_NAME = "NetworkWifiConfig";

    NetworkWifiConfig(const NetworkWifiConfig &def);

    void operator=(const NetworkWifiRuntimeConfig &config);
    void operator=(const NetworkWifiConfig &config);
    bool operator==(const NetworkWifiRuntimeConfig &config) const;

private:
    NetworkWifiConfig(const char *ssid, const char *password);

    static NetworkWifiConfig *defaultInstance;
};

struct NetworkWifiRuntimeConfig
{
    static constexpr const char *PATH = "/network_wifi";
    static constexpr uint8_t KEY = 'S';

    String32 ssid;
    String64 password;
    NetworkWifiRuntimeConfig() = default;
    NetworkWifiRuntimeConfig(const NetworkWifiConfig &config);
    void operator=(const NetworkWifiConfig &config);
};

#endif // NETWORK_CONFIG_MODELS_H