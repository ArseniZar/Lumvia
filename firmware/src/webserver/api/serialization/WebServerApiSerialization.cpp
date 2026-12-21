#include "WebServerApiSerialization.h"

namespace api::webserver
{
    gson::Str serializeResponse(const ErrorResponse &response)
    {
        gson::Str j;
        j('{');
        j[F("message")].escape(response.message);
        j('}');
        return j;
    }
}
