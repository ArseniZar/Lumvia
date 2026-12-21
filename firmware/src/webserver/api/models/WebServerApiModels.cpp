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

    std::unique_ptr<json::validate::Result> ConnectWifiNetworkRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, ssid, rule::length(1, 32), F("must be 1-32 characters")),
                                         JSON_RULE(*this, password, [](const auto &value) { return value.length() == 0 || value.length() >= 8; }, F("must be empty or 8-64 characters")),
                                         JSON_RULE(*this, password, rule::printableAscii(), F("must contain only printable ASCII characters")),
                                         JSON_RULE(*this, password, [](const auto &value) { return value.length() < 64 || rule::onlyChars("0123456789abcdefABCDEF")(value); }, F("of 64 characters must be a hex key"))});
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

    std::unique_ptr<json::validate::Result> UpdateNetworkConfigRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, apSsid, rule::length(1, 32), F("must be 1-32 characters")),
                                         JSON_RULE(*this, apPassword, rule::length(8, 63), F("must be 8-63 characters")),
                                         JSON_RULE(*this, apPassword, rule::printableAscii(), F("must contain only printable ASCII characters")),
                                         JSON_RULE(*this, mdnsName, rule::length(1, 32), F("must be 1-32 characters")),
                                         JSON_RULE(*this, mdnsName, rule::onlyChars("abcdefghijklmnopqrstuvwxyz0123456789-"), F("must contain only a-z, 0-9 and '-'")),
                                         JSON_RULE(*this, mdnsName, rule::notAtEdges('-'), F("must not start or end with '-'")),
                                         JSON_RULE(*this, wifiConnectionTimeoutMs, rule::range(5000, 60000), F("must be between 5000 and 60000"))});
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

    std::unique_ptr<json::validate::Result> UpdateDeviceLedConfigRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, countLed, rule::range(1, 300), F("must be between 1 and 300")),
                                         JSON_RULE(*this, deviceName, rule::length(1, 32), F("must be 1-32 characters")),
                                         JSON_RULE(*this, deviceName, rule::noControlChars(), F("must not contain control characters")),
                                         JSON_RULE(*this, deviceName, rule::notAtEdges(' '), F("must not start or end with a space"))});
    }

    /*===================================== UpdateTelegramBotConfig ==========================================================*/
    std::unique_ptr<json::parse::Result> UpdateTelegramBotConfigRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateTelegramBotConfigRequest>>();
        UpdateTelegramBotConfigRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, token)});
        if (error)
        {
            return error;
        }
        return success;
    }

    std::unique_ptr<json::validate::Result> UpdateTelegramBotConfigRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, token, rule::length(32, 61), F("must be 32-61 characters")),
                                         JSON_RULE(*this, token, rule::onlyChars("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-:"), F("contains invalid characters"))});
    }

    /*===================================== GetNetworkConfig ==========================================================*/
    namespace GetNetworkConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
    }

    GetNetworkConfigResponse::GetNetworkConfigResponse(const String32 &ssid, const String32 &apSsid,
                                                       const String32 &mdnsName, const uint32_t wifiConnectionTimeoutMs,
                                                       const ModelBaseResponse &base)
        : ModelBaseResponse(base), ssid(ssid), apSsid(apSsid),
          mdnsName(mdnsName), wifiConnectionTimeoutMs(wifiConnectionTimeoutMs) {}

    gson::Str GetNetworkConfigResponse::toJson() const
    {
        using namespace GetNetworkConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, ssid),
                                                 JSON_FIELD(*this, apSsid),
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

    GetTelegramBotConfigResponse::GetTelegramBotConfigResponse(const ModelBaseResponse &base)
        : ModelBaseResponse(base) {}

    gson::Str GetTelegramBotConfigResponse::toJson() const
    {
        using namespace GetTelegramBotConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG]('{');
        j('}');
        return j;
    }

    /*===================================== other ==========================================================*/
}
