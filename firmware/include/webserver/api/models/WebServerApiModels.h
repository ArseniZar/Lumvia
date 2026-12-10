#pragma once
#ifndef WEBSERVER_API_MODELS_H
#define WEBSERVER_API_MODELS_H

#include <Arduino.h>
#include <optional>

#include "WebServerApiModelsBase.h"
#include "WifiNetwork.h"
#include "WifiState.h"

namespace api::webserver
{
    class ScanWifiNetworkStartedResponse final : public ModelBaseResponse
    {
    public:
        bool status;
        ScanWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== GetScanStatus =======================================================*/
    class GetScanStatusResponse final : public ModelBaseResponse
    {
    public:
        ScanState status;
        GetScanStatusResponse(ScanState &&status, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== ScanWifiNetwork =======================================================*/
    class ScanWifiNetworkResponse final : public ModelBaseResponse
    {
    public:
        std::vector<WifiNetwork> networks;
        ScanWifiNetworkResponse(std::vector<WifiNetwork> &&networks, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== ConnectWifiNetworkStarted ====================================================*/
    class ConnectWifiNetworkRequest final : public ModelBaseRequest
    {
    public:
        String32 ssid;
        String32 password;
        ConnectWifiNetworkRequest(const char *ssid, const char *password, ModelBaseRequest &&base);
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    class ConnectWifiNetworkStartedResponse final : public ModelBaseResponse
    {
    public:
        bool status;
        ConnectWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== GetStatusWifi =======================================================*/
    class GetWifiStatusResponse final : public ModelBaseResponse
    {
    public:
        ConnState status;
        GetWifiStatusResponse(ConnState &&status, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== UpdateNetworkConfig =======================================================*/
    class UpdateNetworkConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<String32> apSsid;
        std::optional<String32> apPassword;
        std::optional<String32> mdnsName;
        std::optional<uint32_t> wifiConnectionTimeoutMs;
        UpdateNetworkConfigRequest(std::optional<String32> &&apSsid, std::optional<String32> &&apPassword,
                                   std::optional<String32> &&mdnsName, std::optional<uint32_t> &&wifiConnectionTimeoutMs, ModelBaseRequest &&base);
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    /*===================================== UpdateDeviceLedConfig =======================================================*/
    class UpdateDeviceLedConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<uint16_t> countLed;
        std::optional<String32> deviceName;
        UpdateDeviceLedConfigRequest(std::optional<uint16_t> &&countLed, std::optional<String32> &&deviceName, ModelBaseRequest &&base);
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    /*===================================== UpdateTelegramBotConfig =======================================================*/
    class UpdateTelegramBotConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<String64> token;
        std::optional<uint8_t> limitMessage;
        std::optional<uint16_t> periodUpdate;
        UpdateTelegramBotConfigRequest(std::optional<String64> &&token, std::optional<uint8_t> &&limitMessage, std::optional<uint16_t> &&periodUpdate, ModelBaseRequest &&base);
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    /*===================================== UpdateAppConfig =======================================================*/
    class UpdateAppConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<uint32_t> webServerInactivityPeriodMs;
        std::optional<uint32_t> wifiReconnectPeriodMs;
        std::optional<uint32_t> applyConfigTimeoutMs;
        std::optional<uint32_t> saveConfigTimeoutMs;
        std::optional<uint32_t> holdButtonTimeoutMs;
        UpdateAppConfigRequest(std::optional<uint32_t> &&webServerInactivityPeriodMs, std::optional<uint32_t> &&wifiReconnectPeriodMs,
                               std::optional<uint32_t> &&applyConfigTimeoutMs, std::optional<uint32_t> &&saveConfigTimeoutMs, std::optional<uint32_t> &&holdButtonTimeoutMs, ModelBaseRequest &&base);
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    /*===================================== GetNetworkConfig =======================================================*/
    class GetNetworkConfigResponse final : public ModelBaseResponse
    {
    public:
        String32 ssid;
        String32 password;
        String32 apSsid;
        String32 apPassword;
        String32 mdnsName;
        uint32_t wifiConnectionTimeoutMs;
        GetNetworkConfigResponse(const String32 &ssid, const String32 &password, const String32 &apSsid, const String32 &apPassword,
                                 const String32 &mdnsName, const uint32_t wifiConnectionTimeoutMs, const ModelBaseResponse &base);
        gson::Str toJson() const;
    };

    /*===================================== GetDeviceLedConfig =======================================================*/
    class GetDeviceLedConfigResponse final : public ModelBaseResponse
    {
    public:
        uint8_t pin;
        uint16_t countLed;
        String32 deviceName;
        GetDeviceLedConfigResponse(const uint8_t pin, const uint16_t countLed, const String32 &deviceName, const ModelBaseResponse &base);
        gson::Str toJson() const;
    };

    /*===================================== GetTelegramBotConfig =======================================================*/
    class GetTelegramBotConfigResponse final : public ModelBaseResponse
    {
    public:
        String64 token;
        uint8_t limitMessage;
        uint16_t periodUpdate;
        GetTelegramBotConfigResponse(const String64 &token, const uint8_t limitMessage, const uint16_t periodUpdate, const ModelBaseResponse &base);
        gson::Str toJson() const;
    };

    /*===================================== GetAppConfig =======================================================*/
    class GetAppConfigResponse final : public ModelBaseResponse
    {
    public:
        uint32_t webServerInactivityPeriodMs;
        uint32_t wifiReconnectPeriodMs;
        uint32_t applyConfigTimeoutMs;
        uint32_t saveConfigTimeoutMs;
        uint32_t holdButtonTimeoutMs;
        uint8_t buttonPin;
        GetAppConfigResponse(uint32_t webServerInactivityPeriodMs, uint32_t wifiReconnectPeriodMs,
                             uint32_t applyConfigTimeoutMs, uint32_t saveConfigTimeoutMs, uint32_t holdButtonTimeoutMs, uint8_t buttonPin, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== other =======================================================*/
}
#endif // WEBSERVER_API_MODELS_H
