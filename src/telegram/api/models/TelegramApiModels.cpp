#include "TelegramApiModels.h"

namespace api::telegram
{
    /*===================================== UpdateLedDevice =======================================================*/

    namespace UpdateLedDeviceRequestKey
    {
        constexpr const char *COLOR = "color";
        constexpr const char *STATUS = "status";
    }

    UpdateLedDeviceRequest::UpdateLedDeviceRequest(const char *color, const bool status, const ModelBaseRequest &base) : ModelBaseRequest(base), color(color), status(status) {}
    UpdateLedDeviceRequest::UpdateLedDeviceRequest(const char *color, const bool status, ModelBaseRequest &&base) : ModelBaseRequest(std::move(base)), color(color), status(status) {}

    std::variant<json::ParseSuccess<UpdateLedDeviceRequest>, json::ParseError> UpdateLedDeviceRequest::fromJson(const gson::Entry &json)
    {
        using namespace UpdateLedDeviceRequestKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {COLOR, {json::ValueType::String8}},
            {STATUS, {json::ValueType::Bool}}};

        auto parseBase = ModelBaseRequest::fromJson(json);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<ModelBaseRequest>>(parseBase);

        auto parseUpdateLedDevice = json::parse::parse(json, keys);
        if (auto *parseUpdateLedDeviceError = std::get_if<json::ParseError>(&parseUpdateLedDevice))
        {
            return *parseUpdateLedDeviceError;
        }

        auto &parseUpdateLedDeviceSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseUpdateLedDevice);

        const String8 &color = std::get<String8>(parseUpdateLedDeviceSuccess.result[COLOR]);
        const bool status = std::get<bool>(parseUpdateLedDeviceSuccess.result[STATUS]);

        return json::ParseSuccess<UpdateLedDeviceRequest>(std::move(UpdateLedDeviceRequest(color.c_str(), status, std::move(parseBaseSuccess.result))));
    }

    /*===================================== GetInfoLedDevice ==========================================================*/

    namespace GetInfoLedDeviceResponseKey
    {
        constexpr const char *NAME = "name";
        constexpr const char *MDNSNAME = "mdnsName";
        constexpr const char *INFO = "info";
    }

    GetInfoLedDeviceResponse::GetInfoLedDeviceResponse(const char *name, const char *mdnsName, const ModelBaseResponse &base) : ModelBaseResponse(base), name(name), mdnsName(mdnsName) {}
    GetInfoLedDeviceResponse::GetInfoLedDeviceResponse(const char *name, const char *mdnsName, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), name(name), mdnsName(mdnsName) {}

    gson::Str GetInfoLedDeviceResponse::toJson() const
    {
        using namespace GetInfoLedDeviceResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {
            {NAME, {name}},
            {MDNSNAME, {mdnsName}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[INFO] = json::serialization::serialization(pairs);
        return j;
    }

    /*===================================== GetStateLedDevice ==========================================================*/

    namespace GetStateLedDeviceResponseKey
    {
        constexpr const char *COLOR = "color";
        constexpr const char *STATUS = "status";
        constexpr const char *STATE = "state";
    }

    GetStateLedDeviceResponse::GetStateLedDeviceResponse(const char *color, const bool status, const ModelBaseResponse &base) : ModelBaseResponse(base), color(color), status(status) {}
    GetStateLedDeviceResponse::GetStateLedDeviceResponse(const char *color, const bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), color(color), status(status) {}

    gson::Str GetStateLedDeviceResponse::toJson() const
    {
        using namespace GetStateLedDeviceResponseKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {
            {COLOR, {color}},
            {STATUS, {status}}};
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATE] = json::serialization::serialization(pairs);
        return j;
    }

    /*========================================= other ==========================================================*/
}