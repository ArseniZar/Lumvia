#pragma once
#ifndef WEBSERVER_API_MODELS_BASE_H
#define WEBSERVER_API_MODELS_BASE_H

#include <Arduino.h>

#include "JsonParse.h"
#include "JsonSerialization.h"

namespace api::webserver
{
    /*==========================================================ModelRequest===============================================*/

    class ModelBaseRequest
    {
    public:
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
    };

    /*==========================================================ModelResponse==============================================*/

    class ModelBaseResponse
    {
    public:
        gson::Str toJson() const;
    };
}

#endif // WEBSERVER_API_MODELS_BASE_H