#include "WebServerApiSerialization.h"

namespace api::webserver
{
    gson::Str serializeResponse(const ErrorResponse &response)
    {
        gson::Str j;
        j('{');
        j[F("message")] = response.message;
        j('}');
        return j;
    }
}
