#include "WebServerApiModels.h"

namespace api::webserver
{
    /*===================================== ScanWifiNetworkStarted ==========================================================*/
    namespace ScanWifiNetworkStartedResponceKey
    {
        constexpr const char *SCAN = "scan";
        constexpr const char *STARTED = "started";
    }

    ScanWifiNetworkStartedResponse::ScanWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(status) {};

    gson::Str ScanWifiNetworkStartedResponse::toJson() const
    {
        using namespace ScanWifiNetworkStartedResponceKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[SCAN]('{');
        j += json::serialization::serialization({{STARTED, {status}}});
        j('}');
        return j;
    }

    /*===================================== GetScanStatus ==========================================================*/
    namespace GetScanStatusResponseKey
    {
        constexpr const char *STATUS = "status";
        constexpr const char *CODE = "code";
    }

    GetScanStatusResponse::GetScanStatusResponse(ScanState &&status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(std::move(status)) {};

    gson::Str GetScanStatusResponse::toJson() const
    {
        using namespace GetScanStatusResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATUS]('{');
        j += json::serialization::serialization({{CODE, {static_cast<int>(status)}}});
        j('}');
        return j;
    }

    /*===================================== ScanNetworks ==========================================================*/
    namespace ScanNetworksResponceKey
    {
        constexpr const char *NETWORKS = "networks";
    }

    ScanWifiNetworkResponse::ScanWifiNetworkResponse(std::vector<WifiNetwork> &&networks, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), networks(std::move(networks)) {};

    gson::Str ScanWifiNetworkResponse::toJson() const
    {
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[ScanNetworksResponceKey::NETWORKS]('[');

        for (size_t i = 0; i < networks.size(); i++)
        {
            j('{');
            j += json::serialization::serialization({JSON_FIELD(networks[i], ssid),
                                                     JSON_FIELD(networks[i], password),
                                                     JSON_FIELD(networks[i], rssi),
                                                     JSON_FIELD(networks[i], encryptionType),
                                                     JSON_FIELD(networks[i], channel),
                                                     JSON_FIELD(networks[i], bssid),
                                                     JSON_FIELD(networks[i], hidden)});
            j('}');
        }
        j(']');
        return j;
    }

    /*===================================== ConnectWifiNetwork ==========================================================*/
    std::unique_ptr<json::parse::Result> ConnectWifiNetworkRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<ConnectWifiNetworkRequest>>();
        ConnectWifiNetworkRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, ssid),
                                               JSON_FIELD(request, password)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*--------------------------------------------------------------------------------------------------------------*/

    namespace ConnectWifiNetworkStartedResponceKey
    {
        constexpr const char *CONNECT = "connect";
        constexpr const char *STARTED = "started";

    }

    ConnectWifiNetworkStartedResponse::ConnectWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(status) {}

    gson::Str ConnectWifiNetworkStartedResponse::toJson() const
    {
        using namespace ConnectWifiNetworkStartedResponceKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONNECT]('{');
        j += json::serialization::serialization({{STARTED, {status}}});
        j('}');
        return j;
    }

    /*===================================== GetStatusWifi ==========================================================*/
    namespace GetStatusWifiResponceKey
    {
        constexpr const char *STATUS = "status";
        constexpr const char *CODE = "code";
    }

    GetWifiStatusResponse::GetWifiStatusResponse(ConnState &&status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(std::move(status)) {};

    gson::Str GetWifiStatusResponse::toJson() const
    {
        using namespace GetStatusWifiResponceKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATUS]('{');
        j += json::serialization::serialization({{CODE, {static_cast<int>(status)}}});
        j('}');
        return j;
    }

    /*===================================== UpdateNetworkConfig ==========================================================*/
    std::unique_ptr<json::parse::Result> UpdateNetworkConfigRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateNetworkConfigRequest>>();
        UpdateNetworkConfigRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, apSsid),
                                               JSON_FIELD(request, apPassword),
                                               JSON_FIELD(request, mdnsName),
                                               JSON_FIELD(request, wifiConnectionTimeoutMs)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*===================================== UpdateDeviceLedConfig ==========================================================*/
    std::unique_ptr<json::parse::Result> UpdateDeviceLedConfigRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateDeviceLedConfigRequest>>();
        UpdateDeviceLedConfigRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, countLed),
                                               JSON_FIELD(request, deviceName)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*===================================== UpdateTelegramBotConfig ==========================================================*/
    std::unique_ptr<json::parse::Result> UpdateTelegramBotConfigRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateTelegramBotConfigRequest>>();
        UpdateTelegramBotConfigRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, token),
                                               JSON_FIELD(request, limitMessage),
                                               JSON_FIELD(request, periodUpdate)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*===================================== UpdateAppConfig ==========================================================*/
    std::unique_ptr<json::parse::Result> UpdateAppConfigRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateAppConfigRequest>>();
        UpdateAppConfigRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, wifiReconnectPeriodMs),
                                               JSON_FIELD(request, applyConfigTimeoutMs),
                                               JSON_FIELD(request, saveConfigTimeoutMs),
                                               JSON_FIELD(request, configInactivityTimeoutMs),
                                               JSON_FIELD(request, configFirstVisitTimeoutMs)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*===================================== GetNetworkConfig ==========================================================*/
    namespace GetNetworkConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
    }

    GetNetworkConfigResponse::GetNetworkConfigResponse(const String32 &ssid, const String64 &password,
                                                       const String32 &apSsid, const StringN<63> &apPassword,
                                                       const String32 &mdnsName, const uint32_t wifiConnectionTimeoutMs,
                                                       const ModelBaseResponse &base)
        : ModelBaseResponse(base), ssid(ssid), password(password),
          apSsid(apSsid), apPassword(apPassword),
          mdnsName(mdnsName), wifiConnectionTimeoutMs(wifiConnectionTimeoutMs) {}


    gson::Str GetNetworkConfigResponse::toJson() const
    {
        using namespace GetNetworkConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, ssid),
                                                 JSON_FIELD(*this, password),
                                                 JSON_FIELD(*this, apSsid),
                                                 JSON_FIELD(*this, apPassword),
                                                 JSON_FIELD(*this, mdnsName),
                                                 JSON_FIELD(*this, wifiConnectionTimeoutMs)});
        j('}');
        return j;
    }

    /*===================================== GetDeviceLedConfig ==========================================================*/
    namespace GetDeviceLedConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
    }

    GetDeviceLedConfigResponse::GetDeviceLedConfigResponse(const uint8_t pin, const uint16_t countLed, const String32 &deviceName, const ModelBaseResponse &base)
        : ModelBaseResponse(base), pin(pin), countLed(countLed), deviceName(deviceName) {}


    gson::Str GetDeviceLedConfigResponse::toJson() const
    {
        using namespace GetDeviceLedConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, pin),
                                                 JSON_FIELD(*this, countLed),
                                                 JSON_FIELD(*this, deviceName)});
        j('}');
        return j;
    }

    /*===================================== GetTelegramBotConfig ==========================================================*/
    namespace GetTelegramBotConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
    }

    GetTelegramBotConfigResponse::GetTelegramBotConfigResponse(const String64 &token, const uint8_t limitMessage, const uint16_t periodUpdate, const ModelBaseResponse &base)
        : ModelBaseResponse(base), token(token), limitMessage(limitMessage), periodUpdate(periodUpdate) {}


    gson::Str GetTelegramBotConfigResponse::toJson() const
    {
        using namespace GetTelegramBotConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, token),
                                                 JSON_FIELD(*this, limitMessage),
                                                 JSON_FIELD(*this, periodUpdate)});
        j('}');
        return j;
    }
    /*===================================== GetAppConfig ==========================================================*/
    namespace GetAppConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
    }


    GetAppConfigResponse::GetAppConfigResponse(uint32_t wifiReconnectPeriodMs, uint32_t applyConfigTimeoutMs,
                                               uint32_t saveConfigTimeoutMs, uint32_t configInactivityTimeoutMs,
                                               uint32_t configFirstVisitTimeoutMs, uint8_t buttonPin,
                                               ModelBaseResponse &&base)
        : ModelBaseResponse(std::move(base)), wifiReconnectPeriodMs(wifiReconnectPeriodMs),
          applyConfigTimeoutMs(applyConfigTimeoutMs), saveConfigTimeoutMs(saveConfigTimeoutMs),
          configInactivityTimeoutMs(configInactivityTimeoutMs), configFirstVisitTimeoutMs(configFirstVisitTimeoutMs),
          buttonPin(buttonPin) {}

    gson::Str GetAppConfigResponse::toJson() const
    {
        using namespace GetAppConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, wifiReconnectPeriodMs),
                                                 JSON_FIELD(*this, applyConfigTimeoutMs),
                                                 JSON_FIELD(*this, saveConfigTimeoutMs),
                                                 JSON_FIELD(*this, configInactivityTimeoutMs),
                                                 JSON_FIELD(*this, configFirstVisitTimeoutMs),
                                                 JSON_FIELD(*this, buttonPin)});
        j('}');
        return j;
    }

    /*===================================== other ==========================================================*/
}
