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
        j[SCAN] = json::serialization::serialization({{STARTED, {status}}});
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
        j[STATUS] = json::serialization::serialization({{CODE, {static_cast<int>(status)}}});
        return j;
    }

    /*===================================== ScanNetworks ==========================================================*/
    namespace ScanNetworksResponceKey
    {
        constexpr const char *SSID = "ssid";
        constexpr const char *PASSWORD = "password";
        constexpr const char *RSSI = "rssi";
        constexpr const char *ENCRYPTION = "encryptionType";
        constexpr const char *CHANNEL = "channel";
        constexpr const char *BSSID = "bssid";
        constexpr const char *HIDDEN = "hidden";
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
            using namespace ScanNetworksResponceKey;
            j += json::serialization::serialization({{SSID, {networks[i].ssid}},
                                                     {PASSWORD, {networks[i].password}},
                                                     {RSSI, {networks[i].rssi}},
                                                     {ENCRYPTION, {networks[i].encryptionType}},
                                                     {CHANNEL, {networks[i].channel}},
                                                     {BSSID, {networks[i].bssid}},
                                                     {HIDDEN, {networks[i].hidden}}});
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
        j[CONNECT] = json::serialization::serialization({{STARTED, {status}}});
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
        j[STATUS] = json::serialization::serialization({{CODE, {static_cast<int>(status)}}});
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

        auto error = json::parse::parse(json, {JSON_FIELD(request, webServerInactivityPeriodMs),
                                               JSON_FIELD(request, wifiReconnectPeriodMs),
                                               JSON_FIELD(request, applyConfigTimeoutMs),
                                               JSON_FIELD(request, saveConfigTimeoutMs),
                                               JSON_FIELD(request, holdButtonTimeoutMs)});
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
        constexpr const char *SSID = "ssid";
        constexpr const char *PASSWORD = "password";
        constexpr const char *AP_SSID = "apSsid";
        constexpr const char *AP_PASSWORD = "apPassword";
        constexpr const char *MDNS_NAME = "mdnsName";
        constexpr const char *WIFI_CONNECTION_TIMEOUT_MS = "wifiConnectionTimeoutMs";
    }

    GetNetworkConfigResponse::GetNetworkConfigResponse(const String32 &ssid, const String32 &password,
                                                       const String32 &apSsid, const String32 &apPassword,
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
        j[CONFIG] = json::serialization::serialization({{SSID, {ssid}},
                                                        {PASSWORD, {password}},
                                                        {AP_SSID, {apSsid}},
                                                        {AP_PASSWORD, {apPassword}},
                                                        {MDNS_NAME, {mdnsName}},
                                                        {WIFI_CONNECTION_TIMEOUT_MS, {wifiConnectionTimeoutMs}}});
        return j;
    }

    /*===================================== GetDeviceLedConfig ==========================================================*/
    namespace GetDeviceLedConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
        constexpr const char *PIN = "pin";
        constexpr const char *COUNT_LED = "countLed";
        constexpr const char *DEVICE_NAME = "deviceName";
    }

    GetDeviceLedConfigResponse::GetDeviceLedConfigResponse(const uint8_t pin, const uint16_t countLed, const String32 &deviceName, const ModelBaseResponse &base)
        : ModelBaseResponse(base), pin(pin), countLed(countLed), deviceName(deviceName) {}


    gson::Str GetDeviceLedConfigResponse::toJson() const
    {
        using namespace GetDeviceLedConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization({{PIN, {pin}},
                                                        {COUNT_LED, {countLed}},
                                                        {DEVICE_NAME, {deviceName}}});
        return j;
    }

    /*===================================== GetTelegramBotConfig ==========================================================*/
    namespace GetTelegramBotConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
        constexpr const char *TOKEN = "token";
        constexpr const char *LIMIT_MESSAGE = "limitMessage";
        constexpr const char *PERIOD_UPDATE = "periodUpdate";
    }

    GetTelegramBotConfigResponse::GetTelegramBotConfigResponse(const String64 &token, const uint8_t limitMessage, const uint16_t periodUpdate, const ModelBaseResponse &base)
        : ModelBaseResponse(base), token(token), limitMessage(limitMessage), periodUpdate(periodUpdate) {}


    gson::Str GetTelegramBotConfigResponse::toJson() const
    {
        using namespace GetTelegramBotConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization({{TOKEN, {token}},
                                                        {LIMIT_MESSAGE, {limitMessage}},
                                                        {PERIOD_UPDATE, {periodUpdate}}});
        return j;
    }
    /*===================================== GetAppConfig ==========================================================*/
    namespace GetAppConfigResponseKey
    {
        constexpr const char *CONFIG = "config";
        constexpr const char *WEBSERVER_INACTIVITY_PERIOD_MS = "webServerInactivityPeriodMs";
        constexpr const char *WIFI_RECONNECT_PERIOD_MS = "wifiReconnectPeriodMs";
        constexpr const char *APPLY_CONFIG_TIMEOUT_MS = "applyConfigTimeoutMs";
        constexpr const char *SAVE_CONFIG_TIMEOUT_MS = "saveConfigTimeoutMs";
        constexpr const char *HOLD_BUTTON_TIMEOUT_MS = "holdButtonTimeoutMs";
        constexpr const char *BUTTON_PIN = "buttonPin";
    }


    GetAppConfigResponse::GetAppConfigResponse(uint32_t webServerInactivityPeriodMs, uint32_t wifiReconnectPeriodMs,
                                               uint32_t applyConfigTimeoutMs, uint32_t saveConfigTimeoutMs,
                                               uint32_t holdButtonTimeoutMs, uint8_t buttonPin,
                                               ModelBaseResponse &&base)
        : ModelBaseResponse(std::move(base)), webServerInactivityPeriodMs(webServerInactivityPeriodMs),
          wifiReconnectPeriodMs(wifiReconnectPeriodMs), applyConfigTimeoutMs(applyConfigTimeoutMs),
          saveConfigTimeoutMs(saveConfigTimeoutMs), holdButtonTimeoutMs(holdButtonTimeoutMs),
          buttonPin(buttonPin) {}

    gson::Str GetAppConfigResponse::toJson() const
    {
        using namespace GetAppConfigResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization({{WEBSERVER_INACTIVITY_PERIOD_MS, {webServerInactivityPeriodMs}},
                                                        {WIFI_RECONNECT_PERIOD_MS, {wifiReconnectPeriodMs}},
                                                        {APPLY_CONFIG_TIMEOUT_MS, {applyConfigTimeoutMs}},
                                                        {SAVE_CONFIG_TIMEOUT_MS, {saveConfigTimeoutMs}},
                                                        {HOLD_BUTTON_TIMEOUT_MS, {holdButtonTimeoutMs}},
                                                        {BUTTON_PIN, {buttonPin}}});
        return j;
    }

    /*===================================== other ==========================================================*/
}
