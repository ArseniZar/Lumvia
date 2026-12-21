#pragma once
#ifndef JSON_PARSE_RESULT_H
#define JSON_PARSE_RESULT_H

#include <Arduino.h>
#include <StringN.h>

#include "common/api/json/contract/JsonContract.h"

namespace api::json::parse
{
    /*======================Result=============================*/

    using Result = contract::Result;

    /*======================Success============================*/

    template <typename T>
    struct Success final : public contract::Success
    {
        T result;
    };

    /*=======================Error=============================*/

    struct Error final : public contract::Error
    {
        using contract::Error::Error;
    };
}

#endif // JSON_PARSE_RESULT_H
