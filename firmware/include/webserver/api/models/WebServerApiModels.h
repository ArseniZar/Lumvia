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
        String64 password;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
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
        std::optional<StringN<63>> apPassword;
        std::optional<String32> mdnsName;
        std::optional<uint32_t> wifiConnectionTimeoutMs;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*===================================== UpdateDeviceLedConfig =======================================================*/
    class UpdateDeviceLedConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<uint16_t> countLed;
        std::optional<String32> deviceName;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*===================================== UpdateTelegramBotConfig =======================================================*/
    class UpdateTelegramBotConfigRequest final : public ModelBaseRequest
    {
    public:
        std::optional<String64> token;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*===================================== GetNetworkConfig =======================================================*/
    class GetNetworkConfigResponse final : public ModelBaseResponse
    {
    public:
        String32 ssid;
        String32 apSsid;
        String32 mdnsName;
        uint32_t wifiConnectionTimeoutMs;
        GetNetworkConfigResponse(const String32 &ssid, const String32 &apSsid,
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
        GetTelegramBotConfigResponse(const ModelBaseResponse &base);
        gson::Str toJson() const;
    };

    /*===================================== other =======================================================*/
}
#endif // WEBSERVER_API_MODELS_H
