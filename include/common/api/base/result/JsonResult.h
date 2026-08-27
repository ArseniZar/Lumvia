#pragma once
#ifndef JSON_RESULT_H
#define JSON_RESULT_H

#include <Arduino.h>
#include <StringN.h>

namespace api::json
{
    /*===================ParseSuccess===========================*/

    template <typename T>
    struct ParseSuccess final
    {
        T result;
        ParseSuccess() = delete;
        ParseSuccess(const T &result) : result(result) {}
        ParseSuccess(T &&result) : result(std::move(result)) {}
    };

    /*====================ParseError=================================*/

    struct ParseError final
    {
        String256 message;
        ParseError() = delete;
        ParseError(const char *msg) : message(msg) {}
    };
}

#endif // JSON_RESULT_H