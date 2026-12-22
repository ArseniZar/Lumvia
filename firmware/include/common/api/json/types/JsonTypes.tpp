#pragma once
#include "common/api/json/types/JsonTypes.h"

namespace api::json
{
    template <typename T>
    constexpr ValueType valueTypeOf()
    {
        if constexpr (std::is_same_v<T, bool>)
            return ValueType::Bool;
        else if constexpr (std::is_same_v<T, int>)
            return ValueType::Int;
        else if constexpr (std::is_same_v<T, float>)
            return ValueType::Float;
        else if constexpr (std::is_same_v<T, uint8_t>)
            return ValueType::U_Int8;
        else if constexpr (std::is_same_v<T, uint16_t>)
            return ValueType::U_Int16;
        else if constexpr (std::is_same_v<T, uint32_t>)
            return ValueType::U_Int32;
        else if constexpr (std::is_same_v<T, String8>)
            return ValueType::String8;
        else if constexpr (std::is_same_v<T, StringN<18>>)
            return ValueType::String18;
        else if constexpr (std::is_same_v<T, String32>)
            return ValueType::String32;
        else if constexpr (std::is_same_v<T, StringN<63>>)
            return ValueType::String63;
        else if constexpr (std::is_same_v<T, String64>)
            return ValueType::String64;
        else
            static_assert(sizeof(T) == 0, "Unsupported field type");
    }
}
