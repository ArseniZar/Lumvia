#include "WebServerApiModelsBase.h"

namespace api::webserver
{
    /* ================================================ModelBaseRequest================================================*/

    namespace ModelsBaseRequestResponceKey
    {
        // constexpr const char *META = "meta";
    }

    std::unique_ptr<json::parse::Result> ModelBaseRequest::fromJson(const gson::Entry &json)
    {
        return std::make_unique<json::parse::Success<ModelBaseRequest>>(std::move(ModelBaseRequest()));
    }

    /* ================================================ModelBaseResponce================================================*/

    gson::Str ModelBaseResponse::toJson() const
    {
        gson::Str j;
        return j;
    }
}