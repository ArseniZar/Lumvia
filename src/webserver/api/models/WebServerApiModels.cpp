#include "WebServerApiModels.h"

namespace api::webserver
{
    /*===================================== ScanWifiNetworkStarted ==========================================================*/
    namespace ScanWifiNetworkStartedResponceKey
    {
        constexpr const char *SCAN = "scan";
        constexpr const char *STARTED = "started";
    }

    ScanWifiNetworkStartedResponse::ScanWifiNetworkStartedResponse(const bool status, const ModelBaseResponse &base) : ModelBaseResponse(base), status(status) {};
    ScanWifiNetworkStartedResponse::ScanWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(status) {};

    gson::Str ScanWifiNetworkStartedResponse::toJson() const
    {
        using namespace ScanWifiNetworkStartedResponceKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{STARTED, {status}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[SCAN] = json::serialization::serialization(pairs);
        return j;
    }

    /*===================================== GetScanStatus ==========================================================*/
    namespace GetScanStatusResponseKey
    {
        constexpr const char *STATUS = "status";
        constexpr const char *CODE = "code";
    }

    GetScanStatusResponse::GetScanStatusResponse(const ScanState &status, const ModelBaseResponse &base) : ModelBaseResponse(base), status(status) {};
    GetScanStatusResponse::GetScanStatusResponse(ScanState &&status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(std::move(status)) {};

    gson::Str GetScanStatusResponse::toJson() const
    {
        using namespace GetScanStatusResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{CODE, {static_cast<int>(status)}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATUS] = json::serialization::serialization(pairs);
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

    ScanWifiNetworkResponse::ScanWifiNetworkResponse(const std::vector<WifiNetwork> &networks, const ModelBaseResponse &base) : ModelBaseResponse(base), networks(networks) {};
    ScanWifiNetworkResponse::ScanWifiNetworkResponse(std::vector<WifiNetwork> &&networks, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), networks(std::move(networks)) {};

    gson::Str ScanWifiNetworkResponse::toJson() const
    {
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[ScanNetworksResponceKey::NETWORKS]('[');

        for (size_t i = 0; i < networks.size(); i++)
        {
            using namespace ScanNetworksResponceKey;
            std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{SSID, {networks[i].ssid}},
                                                                                                {PASSWORD, {networks[i].password}},
                                                                                                {RSSI, {networks[i].rssi}},
                                                                                                {ENCRYPTION, {networks[i].encryptionType}},
                                                                                                {CHANNEL, {networks[i].channel}},
                                                                                                {BSSID, {networks[i].bssid}},
                                                                                                {HIDDEN, {networks[i].hidden}}};
            j += json::serialization::serialization(pairs);
        }
        j(']');
        return j;
    }

    /*===================================== ConnectWifiNetwork ==========================================================*/
    namespace ConnectWifiNetworkRequestKey
    {
        constexpr const char *SSID = "ssid";
        constexpr const char *PASSWORD = "password";
    }

    ConnectWifiNetworkRequest::ConnectWifiNetworkRequest(const char *ssid, const char *password, const ModelBaseRequest &base) : ModelBaseRequest(base), ssid(ssid), password(password) {}
    ConnectWifiNetworkRequest::ConnectWifiNetworkRequest(const char *ssid, const char *password, ModelBaseRequest &&base) : ModelBaseRequest(std::move(base)), ssid(ssid), password(password) {}

    std::variant<json::ParseSuccess<ConnectWifiNetworkRequest>, json::ParseError> ConnectWifiNetworkRequest::fromJson(const gson::Entry &json)
    {
        using namespace ConnectWifiNetworkRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {SSID, {json::ValueType::String32}},
            {PASSWORD, {json::ValueType::String32}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

        auto parseConnectNetwork = json::parse::parse(json, keys);
        if (auto *parseConnectNetworkError = std::get_if<json::ParseError>(&parseConnectNetwork))
        {
            return *parseConnectNetworkError;
        }

        auto &parseConnectNetworkSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseConnectNetwork);

        const String32 &ssid = std::get<String32>(parseConnectNetworkSuccess.result[SSID]);
        const String32 &password = std::get<String32>(parseConnectNetworkSuccess.result[PASSWORD]);

        return json::ParseSuccess<ConnectWifiNetworkRequest>(ConnectWifiNetworkRequest(ssid.c_str(), password.c_str(), std::move(parseBaseSuccess.result)));
    }

    /*--------------------------------------------------------------------------------------------------------------*/

    namespace ConnectWifiNetworkStartedResponceKey
    {
        constexpr const char *CONNECT = "connect";
        constexpr const char *STARTED = "started";

    }

    ConnectWifiNetworkStartedResponse::ConnectWifiNetworkStartedResponse(const bool status, const ModelBaseResponse &base) : ModelBaseResponse(base), status(status) {}
    ConnectWifiNetworkStartedResponse::ConnectWifiNetworkStartedResponse(bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(status) {}

    gson::Str ConnectWifiNetworkStartedResponse::toJson() const
    {
        using namespace ConnectWifiNetworkStartedResponceKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{STARTED, {status}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONNECT] = json::serialization::serialization(pairs);
        return j;
    }

    /*===================================== GetStatusWifi ==========================================================*/
    namespace GetStatusWifiResponceKey
    {
        constexpr const char *STATUS = "status";
        constexpr const char *CODE = "code";
    }

    GetWifiStatusResponse::GetWifiStatusResponse(const ConnState &status, const ModelBaseResponse &base) : ModelBaseResponse(base), status(status) {};
    GetWifiStatusResponse::GetWifiStatusResponse(ConnState &&status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), status(std::move(status)) {};

    gson::Str GetWifiStatusResponse::toJson() const
    {
        using namespace GetStatusWifiResponceKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{CODE, {static_cast<int>(status)}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATUS] = json::serialization::serialization(pairs);
        return j;
    }

    /*===================================== UpdateNetworkConfig ==========================================================*/
    namespace UpdateNetworkConfigRequestKey
    {
        constexpr const char *AP_SSID = "apSsid";
        constexpr const char *AP_PASSWORD = "apPassword";
        constexpr const char *MDNS_NAME = "mdnsName";
        constexpr const char *WIFI_CONNECTION_TIMEOUT_MS = "wifiConnectionTimeoutMs";
    }

    UpdateNetworkConfigRequest::UpdateNetworkConfigRequest(const std::optional<String32> apSsid, const std::optional<String32> apPassword,
                                                           const std::optional<String32> mdnsName, const std::optional<uint32_t> wifiConnectionTimeoutMs,
                                                           const ModelBaseRequest &base)
        : ModelBaseRequest(base), apSsid(apSsid),
          apPassword(apPassword), mdnsName(mdnsName),
          wifiConnectionTimeoutMs(wifiConnectionTimeoutMs) {}

    UpdateNetworkConfigRequest::UpdateNetworkConfigRequest(std::optional<String32> &&apSsid, std::optional<String32> &&apPassword,
                                                           std::optional<String32> &&mdnsName, std::optional<uint32_t> &&wifiConnectionTimeoutMs,
                                                           ModelBaseRequest &&base)
        : ModelBaseRequest(std::move(base)), apSsid(std::move(apSsid)),
          apPassword(std::move(apPassword)), mdnsName(std::move(mdnsName)),
          wifiConnectionTimeoutMs(std::move(wifiConnectionTimeoutMs)) {}

    std::variant<json::ParseSuccess<UpdateNetworkConfigRequest>, json::ParseError> UpdateNetworkConfigRequest::fromJson(const gson::Entry &json)
    {
        using namespace UpdateNetworkConfigRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {AP_SSID, {json::ValueType::String32, false}},
            {AP_PASSWORD, {json::ValueType::String32, false}},
            {MDNS_NAME, {json::ValueType::String32, false}},
            {WIFI_CONNECTION_TIMEOUT_MS, {json::ValueType::U_Int32, false}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

        auto parseNetworkConfig = json::parse::parse(json, keys);
        if (auto *parseNetworkConfigError = std::get_if<json::ParseError>(&parseNetworkConfig))
        {
            return *parseNetworkConfigError;
        }

        auto &parseNetworkConfigSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseNetworkConfig);

        std::optional<String32> apSsid = json::converter::toOptional<String32>(std::move(parseNetworkConfigSuccess.result[AP_SSID]));
        std::optional<String32> apPassword = json::converter::toOptional<String32>(std::move(parseNetworkConfigSuccess.result[AP_PASSWORD]));
        std::optional<String32> mdnsName = json::converter::toOptional<String32>(std::move(parseNetworkConfigSuccess.result[MDNS_NAME]));
        std::optional<uint32_t> wifiConnectionTimeoutMs = json::converter::toOptional<uint32_t>(std::move(parseNetworkConfigSuccess.result[WIFI_CONNECTION_TIMEOUT_MS]));

        return json::ParseSuccess<UpdateNetworkConfigRequest>(
            UpdateNetworkConfigRequest(
                std::move(apSsid), std::move(apPassword),
                std::move(mdnsName), std::move(wifiConnectionTimeoutMs),
                std::move(parseBaseSuccess.result)));
    }

    /*===================================== UpdateDeviceLedConfig ==========================================================*/
    namespace UpdateDeviceLedConfigRequestKey
    {
        constexpr const char *COUNT_LED = "countLed";
        constexpr const char *DEVICE_NAME = "deviceName";
    }

    UpdateDeviceLedConfigRequest::UpdateDeviceLedConfigRequest(const std::optional<uint16_t> countLed, const std::optional<String32> deviceName, const ModelBaseRequest &base)
        : ModelBaseRequest(base), countLed(countLed), deviceName(deviceName) {}

    UpdateDeviceLedConfigRequest::UpdateDeviceLedConfigRequest(std::optional<uint16_t> &&countLed, std::optional<String32> &&deviceName, ModelBaseRequest &&base)
        : ModelBaseRequest(std::move(base)), countLed(std::move(countLed)), deviceName(std::move(deviceName)) {}

    std::variant<json::ParseSuccess<UpdateDeviceLedConfigRequest>, json::ParseError> UpdateDeviceLedConfigRequest::fromJson(const gson::Entry &json)
    {
        using namespace UpdateDeviceLedConfigRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {COUNT_LED, {json::ValueType::U_Int16, false}},
            {DEVICE_NAME, {json::ValueType::String32, false}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

        auto parseDeviceLedConfig = json::parse::parse(json, keys);
        if (auto *parseDeviceLedConfigError = std::get_if<json::ParseError>(&parseDeviceLedConfig))
        {
            return *parseDeviceLedConfigError;
        }

        auto &parseDeviceLedConfigSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseDeviceLedConfig);

        std::optional<uint16_t> countLed = json::converter::toOptional<uint16_t>(std::move(parseDeviceLedConfigSuccess.result[COUNT_LED]));
        std::optional<String32> deviceName = json::converter::toOptional<String32>(std::move(parseDeviceLedConfigSuccess.result[DEVICE_NAME]));

        return json::ParseSuccess<UpdateDeviceLedConfigRequest>(
            UpdateDeviceLedConfigRequest(
                std::move(countLed), std::move(deviceName),
                std::move(parseBaseSuccess.result)));
    }

    /*===================================== UpdateTelegramBotConfig ==========================================================*/
    namespace UpdateTelegramBotConfigRequestKey
    {
        constexpr const char *TOKEN = "token";
        constexpr const char *LIMIT_MESSAGE = "limitMessage";
        constexpr const char *PERIOD_UPDATE = "periodUpdate";
    }

    UpdateTelegramBotConfigRequest::UpdateTelegramBotConfigRequest(const std::optional<String64> token, const std::optional<uint8_t> limitMessage, const std::optional<uint16_t> periodUpdate, const ModelBaseRequest &base)
        : ModelBaseRequest(base), token(token), limitMessage(limitMessage), periodUpdate(periodUpdate) {}

    UpdateTelegramBotConfigRequest::UpdateTelegramBotConfigRequest(std::optional<String64> &&token, std::optional<uint8_t> &&limitMessage, std::optional<uint16_t> &&periodUpdate, ModelBaseRequest &&base)
        : ModelBaseRequest(std::move(base)), token(std::move(token)), limitMessage(std::move(limitMessage)), periodUpdate(std::move(periodUpdate)) {}

    std::variant<json::ParseSuccess<UpdateTelegramBotConfigRequest>, json::ParseError> UpdateTelegramBotConfigRequest::fromJson(const gson::Entry &json)
    {
        using namespace UpdateTelegramBotConfigRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {TOKEN, {json::ValueType::String64, false}},
            {LIMIT_MESSAGE, {json::ValueType::U_Int8, false}},
            {PERIOD_UPDATE, {json::ValueType::U_Int16, false}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

        auto parseTelegramBotConfig = json::parse::parse(json, keys);
        if (auto *parseTelegramBotConfigError = std::get_if<json::ParseError>(&parseTelegramBotConfig))
        {
            return *parseTelegramBotConfigError;
        }

        auto &parseTelegramBotConfigSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseTelegramBotConfig);


        std::optional<String64> token = json::converter::toOptional<String64>(std::move(parseTelegramBotConfigSuccess.result[TOKEN]));
        std::optional<uint8_t> limitMessage = json::converter::toOptional<uint8_t>(std::move(parseTelegramBotConfigSuccess.result[LIMIT_MESSAGE]));
        std::optional<uint16_t> periodUpdate = json::converter::toOptional<uint16_t>(std::move(parseTelegramBotConfigSuccess.result[PERIOD_UPDATE]));

        return json::ParseSuccess<UpdateTelegramBotConfigRequest>(
            UpdateTelegramBotConfigRequest(
                std::move(token), std::move(limitMessage), std::move(periodUpdate),
                std::move(parseBaseSuccess.result)));
    }

    /*===================================== UpdateAppConfig ==========================================================*/
    namespace UpdateAppConfigRequestKey
    {
        constexpr const char *WEBSERVER_INACTIVITY_PERIOD_MS = "webServerInactivityPeriodMs";
        constexpr const char *WIFI_RECONNECT_PERIOD_MS = "wifiReconnectPeriodMs";
        constexpr const char *APPLY_CONFIG_TIMEOUT_MS = "applyConfigTimeoutMs";
        constexpr const char *SAVE_CONFIG_TIMEOUT_MS = "saveConfigTimeoutMs";
        constexpr const char *HOLD_BUTTON_TIMEOUT_MS = "holdButtonTimeoutMs";
    }

    UpdateAppConfigRequest::UpdateAppConfigRequest(const std::optional<uint32_t> webServerInactivityPeriodMs, const std::optional<uint32_t> wifiReconnectPeriodMs,
                                                   const std::optional<uint32_t> applyConfigTimeoutMs, const std::optional<uint32_t> saveConfigTimeoutMs, const std::optional<uint32_t> holdButtonTimeoutMs,
                                                   const ModelBaseRequest &base)
        : ModelBaseRequest(base), webServerInactivityPeriodMs(webServerInactivityPeriodMs), wifiReconnectPeriodMs(wifiReconnectPeriodMs),
          applyConfigTimeoutMs(applyConfigTimeoutMs), saveConfigTimeoutMs(saveConfigTimeoutMs), holdButtonTimeoutMs(holdButtonTimeoutMs) {}

    UpdateAppConfigRequest::UpdateAppConfigRequest(std::optional<uint32_t> &&webServerInactivityPeriodMs, std::optional<uint32_t> &&wifiReconnectPeriodMs,
                                                   std::optional<uint32_t> &&applyConfigTimeoutMs, std::optional<uint32_t> &&saveConfigTimeoutMs, std::optional<uint32_t> &&holdButtonTimeoutMs,
                                                   ModelBaseRequest &&base)
        : ModelBaseRequest(std::move(base)), webServerInactivityPeriodMs(std::move(webServerInactivityPeriodMs)), wifiReconnectPeriodMs(std::move(wifiReconnectPeriodMs)),
          applyConfigTimeoutMs(std::move(applyConfigTimeoutMs)), saveConfigTimeoutMs(std::move(saveConfigTimeoutMs)), holdButtonTimeoutMs(std::move(holdButtonTimeoutMs)) {}

    std::variant<json::ParseSuccess<UpdateAppConfigRequest>, json::ParseError> UpdateAppConfigRequest::fromJson(const gson::Entry &json)
    {
        using namespace UpdateAppConfigRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {WEBSERVER_INACTIVITY_PERIOD_MS, {json::ValueType::U_Int32, false}},
            {WIFI_RECONNECT_PERIOD_MS, {json::ValueType::U_Int32, false}},
            {APPLY_CONFIG_TIMEOUT_MS, {json::ValueType::U_Int32, false}},
            {SAVE_CONFIG_TIMEOUT_MS, {json::ValueType::U_Int32, false}},
            {HOLD_BUTTON_TIMEOUT_MS, {json::ValueType::U_Int32, false}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

       auto parseAppConfig = json::parse::parse(json, keys);
        if (auto *parseAppConfigError = std::get_if<json::ParseError>(&parseAppConfig))
        {
            return *parseAppConfigError;
        }

        auto &parseAppConfigSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseAppConfig);

        std::optional<uint32_t> webServerInactivityPeriodMs = json::converter::toOptional<uint32_t>(std::move(parseAppConfigSuccess.result[WEBSERVER_INACTIVITY_PERIOD_MS]));
        std::optional<uint32_t> wifiReconnectPeriodMs = json::converter::toOptional<uint32_t>(std::move(parseAppConfigSuccess.result[WIFI_RECONNECT_PERIOD_MS]));
        std::optional<uint32_t> applyConfigTimeoutMs = json::converter::toOptional<uint32_t>(std::move(parseAppConfigSuccess.result[APPLY_CONFIG_TIMEOUT_MS]));
        std::optional<uint32_t> saveConfigTimeoutMs = json::converter::toOptional<uint32_t>(std::move(parseAppConfigSuccess.result[SAVE_CONFIG_TIMEOUT_MS]));
        std::optional<uint32_t> holdButtonTimeoutMs = json::converter::toOptional<uint32_t>(std::move(parseAppConfigSuccess.result[HOLD_BUTTON_TIMEOUT_MS]));

        return json::ParseSuccess<UpdateAppConfigRequest>(
            UpdateAppConfigRequest(
                std::move(webServerInactivityPeriodMs), std::move(wifiReconnectPeriodMs),
                std::move(applyConfigTimeoutMs), std::move(saveConfigTimeoutMs), std::move(holdButtonTimeoutMs),
                std::move(parseBaseSuccess.result)));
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

    GetNetworkConfigResponse::GetNetworkConfigResponse(String32 &&ssid, String32 &&password,
                                                       String32 &&apSsid, String32 &&apPassword,
                                                       String32 &&mdnsName, uint32_t wifiConnectionTimeoutMs,
                                                       ModelBaseResponse &&base)
        : ModelBaseResponse(std::move(base)), ssid(std::move(ssid)), password(std::move(password)),
          apSsid(std::move(apSsid)), apPassword(std::move(apPassword)),
          mdnsName(std::move(mdnsName)), wifiConnectionTimeoutMs(wifiConnectionTimeoutMs) {}

    gson::Str GetNetworkConfigResponse::toJson() const
    {
        using namespace GetNetworkConfigResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{SSID, {ssid}},
                                                                                            {PASSWORD, {password}},
                                                                                            {AP_SSID, {apSsid}},
                                                                                            {AP_PASSWORD, {apPassword}},
                                                                                            {MDNS_NAME, {mdnsName}},
                                                                                            {WIFI_CONNECTION_TIMEOUT_MS, {wifiConnectionTimeoutMs}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization(pairs);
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

    GetDeviceLedConfigResponse::GetDeviceLedConfigResponse(uint8_t pin, uint16_t countLed, String32 &&deviceName, ModelBaseResponse &&base)
        : ModelBaseResponse(std::move(base)), pin(pin), countLed(countLed), deviceName(std::move(deviceName)) {}

    gson::Str GetDeviceLedConfigResponse::toJson() const
    {
        using namespace GetDeviceLedConfigResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{PIN, {pin}},
                                                                                            {COUNT_LED, {countLed}},
                                                                                            {DEVICE_NAME, {deviceName}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization(pairs);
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

    GetTelegramBotConfigResponse::GetTelegramBotConfigResponse(String64 &&token, uint8_t limitMessage, uint16_t periodUpdate, ModelBaseResponse &&base)
        : ModelBaseResponse(std::move(base)), token(std::move(token)), limitMessage(limitMessage), periodUpdate(periodUpdate) {}

    gson::Str GetTelegramBotConfigResponse::toJson() const
    {
        using namespace GetTelegramBotConfigResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{TOKEN, {token}},
                                                                                            {LIMIT_MESSAGE, {limitMessage}},
                                                                                            {PERIOD_UPDATE, {periodUpdate}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization(pairs);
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

    GetAppConfigResponse::GetAppConfigResponse(const uint32_t webServerInactivityPeriodMs, const uint32_t wifiReconnectPeriodMs,
                                               const uint32_t applyConfigTimeoutMs, const uint32_t saveConfigTimeoutMs,
                                               const uint32_t holdButtonTimeoutMs, const uint8_t buttonPin,
                                               const ModelBaseResponse &base)
        : ModelBaseResponse(base), webServerInactivityPeriodMs(webServerInactivityPeriodMs),
          wifiReconnectPeriodMs(wifiReconnectPeriodMs), applyConfigTimeoutMs(applyConfigTimeoutMs),
          saveConfigTimeoutMs(saveConfigTimeoutMs), holdButtonTimeoutMs(holdButtonTimeoutMs),
          buttonPin(buttonPin) {}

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
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {{WEBSERVER_INACTIVITY_PERIOD_MS, {webServerInactivityPeriodMs}},
                                                                                            {WIFI_RECONNECT_PERIOD_MS, {wifiReconnectPeriodMs}},
                                                                                            {APPLY_CONFIG_TIMEOUT_MS, {applyConfigTimeoutMs}},
                                                                                            {SAVE_CONFIG_TIMEOUT_MS, {saveConfigTimeoutMs}},
                                                                                            {HOLD_BUTTON_TIMEOUT_MS, {holdButtonTimeoutMs}},
                                                                                            {BUTTON_PIN, {buttonPin}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[CONFIG] = json::serialization::serialization(pairs);
        return j;
    }

    /*===================================== other ==========================================================*/
}
