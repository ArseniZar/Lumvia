#pragma once
#ifndef JSON_CONTRACT_H
#define JSON_CONTRACT_H

#include <Arduino.h>
#include <StringN.h>

namespace api::json::contract
{
    /*======================Result=============================*/

    struct Result
    {
        virtual bool isOk() const = 0;
        virtual ~Result() = default;
    };

    /*======================Success============================*/

    struct Success : public Result
    {
        bool isOk() const override { return true; }
    };

    /*=======================Error=============================*/

    struct Error : public Result
    {
        String256 message;
        Error() = delete;
        Error(const char *msg) : message(msg) {}
        Error(const __FlashStringHelper *msg) : message(msg) {}
        bool isOk() const override { return false; }
        virtual uint8_t getCode() const = 0;
    };
}

#endif // JSON_CONTRACT_H
