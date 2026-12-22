#pragma once
#ifndef TELEGRAM_API_MODELS_BASE_H
#define TELEGRAM_API_MODELS_BASE_H

#include <Arduino.h>

#include "JsonParse.h"
#include "JsonSerialization.h"
#include "common/api/json/validate/JsonValidate.h"

namespace api::telegram
{
    /*==========================================================ModelRequest===============================================*/

    class ModelBaseRequest
    {
    public:
        String32 command;
        StringN<18> id; 
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const { return std::make_unique<json::validate::Success>(); }
    };

    /*==========================================================ModelResponse==============================================*/

    class ModelBaseResponse
    {
    public:
        String32 command;
        StringN<18> id;
        ModelBaseResponse(const char *command, const char *id);
        gson::Str toJson() const;
    };
}

#endif // MESSAGE_MODELS_BASE_H