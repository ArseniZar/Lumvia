#pragma once
#include "TelegramApiSerialization.h"

namespace api::telegram
{
    template <typename T>
    gson::Str serializeResponse(const SuccessResponse<T> &response)
    {
        gson::Str j;
        j('{');
        j[F("ok")] = response.isOk();
        j[F("code")] = response.getCode();
        j += response.data.toJson();
        j('}');
        return j;
    }
}
