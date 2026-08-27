#pragma once
#ifndef WEBSERVER_API_MODELS_BASE_H
#define WEBSERVER_API_MODELS_BASE_H

#include <Arduino.h>
#include "JsonParseBase.h"
#include "JsonSerializationBase.h"

namespace api::webserver
{
    /*==========================================================ModelRequest===============================================*/

    class ModelBaseRequest
    {
    public:
        ModelBaseRequest();
        ModelBaseRequest(ModelBaseRequest &&base);
        ModelBaseRequest(const ModelBaseRequest &base);
        virtual ~ModelBaseRequest() = default;
        static std::variant<json::ParseSuccess<ModelBaseRequest>, json::ParseError> fromJson(const gson::Entry &json);
    };

    /*==========================================================ModelResponse==============================================*/

    class ModelBaseResponse
    {
    public:
        ModelBaseResponse();
        ModelBaseResponse(ModelBaseResponse &&base);
        ModelBaseResponse(ModelBaseRequest &&base);
        ModelBaseResponse(const ModelBaseResponse &base);
        ModelBaseResponse(const ModelBaseRequest &base);
        virtual ~ModelBaseResponse() = default;
        gson::Str toJson() const;
    };
}

#endif // WEBSERVER_API_MODELS_BASE_H