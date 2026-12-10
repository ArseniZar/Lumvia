#pragma once
#include "JsonConverter.h"

namespace api::json::converter
{
    template <typename T>
    std::optional<T> toOptional(const Value &value)
    {
        if (const T *p = std::get_if<T>(&value))
        {
            return *p;
        }

        return std::nullopt;
    }
}