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

    std::unique_ptr<json::validate::Result> UpdateLedDeviceRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, color, rule::length(6, 7), F("must be a color in the format #RRGGBB")),
                                         JSON_RULE(*this, color, rule::onlyChars("#0123456789abcdefABCDEF"), F("must be a color in the format #RRGGBB"))});
    }

    /*===================================== UpdateNameLedDevice ===================================================*/

    std::unique_ptr<json::parse::Result> UpdateNameLedDeviceRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<UpdateNameLedDeviceRequest>>();
        UpdateNameLedDeviceRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, command),
                                               JSON_FIELD(request, id),
                                               JSON_FIELD(request, name)});
        if (error)
        {
            return error;
        }
        return success;
    }

    std::unique_ptr<json::validate::Result> UpdateNameLedDeviceRequest::validate() const
    {
        using namespace json::validate;

        return json::validate::validate({JSON_RULE(*this, name, rule::length(1, 32), F("must be 1-32 characters")),
                                         JSON_RULE(*this, name, rule::noControlChars(), F("must not contain control characters")),
                                         JSON_RULE(*this, name, rule::notAtEdges(' '), F("must not start or end with a space"))});
    }

    /*===================================== GetInfoLedDevice ==========================================================*/

    namespace GetInfoLedDeviceResponseKey
    {
        constexpr const char *INFO = "info";
    }

    GetInfoLedDeviceResponse::GetInfoLedDeviceResponse(const char *name, const char *mdnsName, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), name(name), mdnsName(mdnsName) {}

    gson::Str GetInfoLedDeviceResponse::toJson() const
    {
        using namespace GetInfoLedDeviceResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[INFO]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, name),
                                                 JSON_FIELD(*this, mdnsName)});
        j('}');
        return j;
    }

    /*===================================== GetStateLedDevice ==========================================================*/

    namespace GetStateLedDeviceResponseKey
    {
        constexpr const char *STATE = "state";
    }

    GetStateLedDeviceResponse::GetStateLedDeviceResponse(const char *color, const bool status, const char *name, const char *mdnsName, ModelBaseResponse &&base) : ModelBaseResponse(std::move(base)), color(color), status(status), name(name), mdnsName(mdnsName) {}

    gson::Str GetStateLedDeviceResponse::toJson() const
    {
        using namespace GetStateLedDeviceResponseKey;
        gson::Str j;
        j += ModelBaseResponse::toJson();
        j[STATE]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, color),
                                                 JSON_FIELD(*this, status)});
        j('}');
        j[GetInfoLedDeviceResponseKey::INFO]('{');
        j += json::serialization::serialization({JSON_FIELD(*this, name),
                                                 JSON_FIELD(*this, mdnsName)});
        j('}');
        return j;
    }

    /*========================================= other ==========================================================*/
}