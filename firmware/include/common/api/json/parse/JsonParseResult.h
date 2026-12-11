#pragma once
#ifndef JSON_PARSE_RESULT_H
#define JSON_PARSE_RESULT_H

#include <Arduino.h>
#include <StringN.h>

namespace api::json::parse
{
    /*======================Result=============================*/

    struct Result
    {
        virtual bool isOk() const = 0;
        virtual ~Result() = default;
    };

    /*======================Success============================*/

    template <typename T>
    struct Success final : public Result
    {
        T result;
        Success() = default;
        Success(const T &result) : result(result) {}
        Success(T &&result) : result(std::move(result)) {}
        bool isOk() const override { return true; }
    };

    /*=======================Error=============================*/

    struct Error final : public Result
    {
        String256 message;
        Error() = delete;
        Error(const char *msg) : message(msg) {}
        Error(const __FlashStringHelper *msg) : message(msg) {}
        bool isOk() const override { return false; }
    };
}

#endif // JSON_PARSE_RESULT_H
