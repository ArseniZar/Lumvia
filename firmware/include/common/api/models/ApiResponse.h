#pragma once
#ifndef API_RESPONSE_H
#define API_RESPONSE_H

#include <Arduino.h>
#include <StringN.h>

#include "JsonSerialization.h"

namespace api
{
    /*========================SuccessResponse============================*/

    template <typename T>
    struct SuccessResponse final
    {
        int code;
        T data;
        SuccessResponse(int code, const T &data) : code(code), data(data) {}
        SuccessResponse(int code, T &&data) : code(code), data(std::move(data)) {}
        bool isOk() const { return true; }
        int getCode() const { return code; }
    };

    /*=======================NoContentResponse==========================*/

    struct NoContentResponse final
    {
        bool isOk() const { return true; }
        int getCode() const { return 204; }
    };

    /*=========================ErrorResponse===========================*/

    struct ErrorResponse final
    {
        int code;
        Text message;
        ErrorResponse(int code, const char *message) : code(code), message(message) {}
        ErrorResponse(int code, const __FlashStringHelper *message) : code(code), message(message) {}
        bool isOk() const { return false; }
        int getCode() const { return code; };
    };
}
#endif // API_RESPONSE_H