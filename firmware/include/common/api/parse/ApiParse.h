#pragma once
#ifndef API_PARSE_H
#define API_PARSE_H

#include <Arduino.h>
#include <GSON.h>
#include <memory>

#include "common/api/models/ApiRequest.h"
#include "common/api/json/validate/JsonValidateResult.h"

namespace api
{
    template <typename T>
    std::unique_ptr<Request> parseRequest(const Text &message);
}

#include "ApiParse.tpp"

#endif // API_PARSE_H
