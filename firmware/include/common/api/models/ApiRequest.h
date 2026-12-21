#pragma once
#ifndef API_REQUEST_H
#define API_REQUEST_H

#include <Arduino.h>
#include <StringN.h>
#include <memory>

#include "common/api/json/parse/JsonParseResult.h"
#include "common/api/json/contract/JsonContract.h"

namespace api
{
    /*=========================Request=============================*/

    struct Request
    {
        virtual bool isOk() const = 0;
        virtual ~Request() = default;
    };

    /*=======================NoContentRequest===========================*/

    struct NoContentRequest final
    {
    };

    /*========================SuccessRequest============================*/

    template <typename T>
    struct SuccessRequest final : public Request
    {
        explicit SuccessRequest(std::unique_ptr<json::parse::Success<T>> parsed) : parsed(std::move(parsed)) {}
        T &data() { return parsed->result; }
        bool isOk() const override { return true; }

    private:
        std::unique_ptr<json::parse::Success<T>> parsed;
    };

    /*=========================ErrorRequest===========================*/

    struct ErrorRequest final : public Request
    {
        explicit ErrorRequest(std::unique_ptr<json::contract::Error> parsed) : parsed(std::move(parsed)) {}
        const String256 &message() const { return parsed->message; }
        uint8_t getCode() const { return parsed->getCode(); }
        bool isOk() const override { return false; }

    private:
        std::unique_ptr<json::contract::Error> parsed;
    };
}
#endif // API_REQUEST_H