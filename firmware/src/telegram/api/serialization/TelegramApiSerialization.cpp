#include "TelegramApiSerialization.h"

namespace api::telegram
{
    gson::Str serializeResponse(const ErrorResponse &response, const ModelBaseResponse &base)
    {
        gson::Str j;
        j('{');
        j[F("ok")] = response.isOk();
        j[F("code")] = response.getCode();
        j += base.toJson();
        j[F("message")].escape(response.message);
        j('}');
        return j;
    }
}
