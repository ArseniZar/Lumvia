#pragma once
#ifndef WEBSERVER_API_MODELS_BASE_H
#define WEBSERVER_API_MODELS_BASE_H

#include <Arduino.h>

#include "JsonParse.h"
#include "JsonSerialization.h"
#include "common/api/json/validate/JsonValidate.h"

namespace api::webserver
{
    /*==========================================================ModelRequest===============================================*/

    class ModelBaseRequest
    {
    public:
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*==========================================================ModelResponse==============================================*/

    class ModelBaseResponse
    {
    public:
        gson::Str toJson() const;
    };
}

#endif // WEBSERVER_API_MODELS_BASE_H