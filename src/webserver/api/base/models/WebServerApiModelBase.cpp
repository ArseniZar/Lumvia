#include "WebServerApiModelsBase.h"

namespace api::webserver
{
    /* ================================================ModelBaseRequest================================================*/

    namespace ModelsBaseRequestResponceKey
    {
        // constexpr const char *META = "meta";
    }

    ModelBaseRequest::ModelBaseRequest() {}
    ModelBaseRequest::ModelBaseRequest(ModelBaseRequest &&base) {}
    ModelBaseRequest::ModelBaseRequest(const ModelBaseRequest &base) {}

    std::variant<json::ParseSuccess<ModelBaseRequest>, json::ParseError> ModelBaseRequest::fromJson(const gson::Entry &json)
    {
        return json::ParseSuccess<ModelBaseRequest>(ModelBaseRequest());
    }

    /* ================================================ModelBaseResponce================================================*/

    ModelBaseResponse::ModelBaseResponse() {}
    ModelBaseResponse::ModelBaseResponse(ModelBaseResponse &&base) {}
    ModelBaseResponse::ModelBaseResponse(ModelBaseRequest &&base) {}
    ModelBaseResponse::ModelBaseResponse(const ModelBaseResponse &base) {}
    ModelBaseResponse::ModelBaseResponse(const ModelBaseRequest &base) {}

    gson::Str ModelBaseResponse::toJson() const
    {
        gson::Str j;
        return j;
    }
}