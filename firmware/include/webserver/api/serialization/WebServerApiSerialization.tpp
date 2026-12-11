#pragma once
#include "WebServerApiSerialization.h"

namespace api::webserver
{
    template <typename T>
    gson::Str serializeResponse(const SuccessResponse<T> &response)
    {
        gson::Str j;
        j('{');
        j += response.data.toJson();
        j('}');
        return j;
    }
}
