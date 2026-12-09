#pragma once
#include "JsonConverter.h"

namespace api::json
{
    template <typename T>
    std::optional<T> converter::toOptional(const Value &value)
    {
        if (const T *p = std::get_if<T>(&value))
        {
            return *p;
        }

        return std::nullopt;
    }

    template <typename T>
    std::optional<T> converter::toOptional(Value &&value)
    {
        if (T *p = std::get_if<T>(&value))
        {
            return std::move(*p);
        }
        return std::nullopt;
    }
}