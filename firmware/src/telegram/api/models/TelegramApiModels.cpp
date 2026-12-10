#include "TelegramApiModels.h"

namespace api::telegram
{
    /*===================================== UpdateLedDevice =======================================================*/

    std::unique_ptr<json::parse::Result> UpdateLedDeviceRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateLedDeviceRequest>>();
        UpdateLedDeviceRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, command),
                                               JSON_FIELD(request, id),
                                               JSON_FIELD(request, color),
                                               JSON_FIELD(request, status)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /*===================================== GetInfoLedDevice ==========================================================*/

    namespace GetInfoLedDeviceResponseKey
    {
        constexpr const char *NAME = "name";
        constexpr const char *MDNSNAME = "mdnsName";
        constexpr const char *INFO = "info";
    }

    GetInfoLedDeviceResponse::GetInfoLedDeviceResponse(const char *name, const char *mdnsName, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), name(name), mdnsName(mdnsName) {}

    gson::Str GetInfoLedDeviceResponse::toJson() const
    {
        using namespace GetInfoLedDeviceResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[INFO] = json::serialization::serialization({{NAME, {name}},
                                                      {MDNSNAME, {mdnsName}}});
        return j;
    }

    /*===================================== GetStateLedDevice ==========================================================*/

    namespace GetStateLedDeviceResponseKey
    {
        constexpr const char *COLOR = "color";
        constexpr const char *STATUS = "status";
        constexpr const char *STATE = "state";
    }

    GetStateLedDeviceResponse::GetStateLedDeviceResponse(const char *color, const bool status, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), color(color), status(status) {}

    gson::Str GetStateLedDeviceResponse::toJson() const
    {
        using namespace GetStateLedDeviceResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATE] = json::serialization::serialization({{COLOR, {color}},
                                                       {STATUS, {status}}});
        return j;
    }

    /*========================================= other ==========================================================*/
}