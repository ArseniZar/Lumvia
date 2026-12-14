#include "NetworkConfigModels.h"

NetworkConfig *NetworkConfig::defaultInstance = nullptr;

NetworkConfig::NetworkConfig(const NetworkConfig &def)
    : apSsid(def.apSsid), apPassword(def.apPassword),
      mdnsName(def.mdnsName),
      wifiConnectionTimeoutMs(def.wifiConnectionTimeoutMs)
{
}

NetworkConfig::NetworkConfig(const char *apSsid, const char *apPassword,
                             const char *mdnsName,
                             uint32_t wifiConnectionTimeoutMs)
    : apSsid(apSsid), apPassword(apPassword),
      mdnsName(mdnsName),
      wifiConnectionTimeoutMs(wifiConnectionTimeoutMs)
{
}

const NetworkConfig &NetworkConfig::defaultConfig(const char *apSsid,
                                                  const char *apPassword,
                                                  const char *mdnsName,
                                                  uint32_t wifiConnectionTimeoutMs)
{
    if (!defaultInstance)
    {
        defaultInstance = new NetworkConfig(apSsid, apPassword, mdnsName, wifiConnectionTimeoutMs);
    }
    return *defaultInstance;
}

const NetworkConfig &NetworkConfig::fromDefault()
{
    return *defaultInstance;
}

void NetworkConfig::operator=(const NetworkRuntimeConfig &config)
{
    apSsid = config.apSsid;
    apPassword = config.apPassword;
    mdnsName = config.mdnsName;
    wifiConnectionTimeoutMs = config.wifiConnectionTimeoutMs;
}

void NetworkConfig::operator=(const NetworkConfig &config)
{
    apSsid = config.apSsid;
    apPassword = config.apPassword;
    mdnsName = config.mdnsName;
    wifiConnectionTimeoutMs = config.wifiConnectionTimeoutMs;
}

bool NetworkConfig::operator==(const NetworkRuntimeConfig &config) const
{
    return (wifiConnectionTimeoutMs == config.wifiConnectionTimeoutMs) &&
           (apSsid == config.apSsid) &&
           (apPassword == config.apPassword) &&
           (mdnsName == config.mdnsName);
}

NetworkRuntimeConfig::NetworkRuntimeConfig(const NetworkConfig &config)
    : apSsid(config.apSsid), apPassword(config.apPassword),
      mdnsName(config.mdnsName),
      wifiConnectionTimeoutMs(config.wifiConnectionTimeoutMs)
{
}

void NetworkRuntimeConfig::operator=(const NetworkConfig &config)
{
    apSsid = config.apSsid;
    apPassword = config.apPassword;
    mdnsName = config.mdnsName;
    wifiConnectionTimeoutMs = config.wifiConnectionTimeoutMs;
}

NetworkWifiConfig *NetworkWifiConfig::defaultInstance = nullptr;

NetworkWifiConfig::NetworkWifiConfig(const NetworkWifiConfig &def)
    : ssid(def.ssid), password(def.password)
{
}

NetworkWifiConfig::NetworkWifiConfig(const char *ssid, const char *password)
    : ssid(ssid), password(password)
{
}

const NetworkWifiConfig &NetworkWifiConfig::defaultConfig(const char *ssid, const char *password)
{
    if (!defaultInstance)
    {
        defaultInstance = new NetworkWifiConfig(ssid, password);
    }
    return *defaultInstance;
}

const NetworkWifiConfig &NetworkWifiConfig::fromDefault()
{
    return *defaultInstance;
}

void NetworkWifiConfig::operator=(const NetworkWifiRuntimeConfig &config)
{
    ssid = config.ssid;
    password = config.password;
}

void NetworkWifiConfig::operator=(const NetworkWifiConfig &config)
{
    ssid = config.ssid;
    password = config.password;
}

bool NetworkWifiConfig::operator==(const NetworkWifiRuntimeConfig &config) const
{
    return (ssid == config.ssid) &&
           (password == config.password);
}

NetworkWifiRuntimeConfig::NetworkWifiRuntimeConfig(const NetworkWifiConfig &config)
    : ssid(config.ssid), password(config.password)
{
}

void NetworkWifiRuntimeConfig::operator=(const NetworkWifiConfig &config)
{
    ssid = config.ssid;
    password = config.password;
}
