#pragma once
#ifndef JSON_VALIDATE_RESULT_H
#define JSON_VALIDATE_RESULT_H

#include "common/api/json/contract/JsonContract.h"

namespace api::json::validate
{
    /*======================Result=============================*/

    using Result = contract::Result;

    /*======================Success============================*/

    struct Success final : public contract::Success
    {
        using contract::Success::Success;
    };

    /*=======================Error=============================*/

    struct Error final : public contract::Error
    {
        static constexpr uint8_t CODE = 0x02;
        using contract::Error::Error;
        uint8_t getCode() const override { return CODE; }
    };
}

#endif // JSON_VALIDATE_RESULT_H
