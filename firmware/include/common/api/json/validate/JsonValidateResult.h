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
        using contract::Error::Error;
    };
}

#endif // JSON_VALIDATE_RESULT_H
