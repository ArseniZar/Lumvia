#pragma once
#ifndef API_PARSE_H
#define API_PARSE_H

#include <Arduino.h>
#include <GSON.h>
#include <variant>
#include "ApiRequest.h"

namespace api
{
    template <typename T>
    std::variant<SuccessRequest<T>, ErrorRequest> parseRequest(const char* message);
}

#include "ApiParse.tpp"

#endif // API_PARSE_H
