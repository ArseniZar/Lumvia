#include <Arduino.h>

#include "common/api/json/parse/JsonConverter.h"

namespace api::json::converter
{
    bool isCompatible(JsonType actualType, ValueType expectedType)
    {
        switch (expectedType)
        {
        case ValueType::Int:
        case ValueType::U_Int32:
        case ValueType::U_Int8:
        case ValueType::U_Int16:
            return actualType == JsonType::Int;
        case ValueType::Float:
            return actualType == JsonType::Float || actualType == JsonType::Int;
        case ValueType::Bool:
            return actualType == JsonType::Bool;
        case ValueType::String8:
        case ValueType::String18:
        case ValueType::String32:
        case ValueType::String63:
        case ValueType::String64:
            return actualType == JsonType::String;
        }
        return false;
    }

    namespace
    {
        template <typename T, typename V>
        bool write(void *target, bool optional, V value)
        {
            if (optional)
            {
                static_cast<std::optional<T> *>(target)->emplace(value);
            }
            else
            {
                *static_cast<T *>(target) = value;
            }
            return true;
        }
    }

    bool convert(const char *rawValue, ValueType expectedType, void *target, bool optional)
    {
        const Text data(rawValue);

        if (!data.valid())
        {
            return false;
        }

        switch (expectedType)
        {
        case ValueType::Int:
        {
            return write<int>(target, optional, static_cast<int>(data.toInt()));
        }

        case ValueType::U_Int8:
        {
            const int parsed = data.toInt();
            if (parsed < 0 || parsed > std::numeric_limits<uint8_t>::max())
            {
                return false;
            }
            return write<uint8_t>(target, optional, static_cast<uint8_t>(parsed));
        }

        case ValueType::U_Int16:
        {
            const int parsed = data.toInt();
            if (parsed < 0 || parsed > std::numeric_limits<uint16_t>::max())
            {
                return false;
            }
            return write<uint16_t>(target, optional, static_cast<uint16_t>(parsed));
        }

        case ValueType::U_Int32:
        {
            const int64_t parsed = data.toInt64();
            if (parsed < 0 || parsed > std::numeric_limits<uint32_t>::max())
            {
                return false;
            }
            return write<uint32_t>(target, optional, static_cast<uint32_t>(parsed));
        }

        case ValueType::Float:
        {
            const float parsed = data.toFloat();
            if (std::isnan(parsed))
            {
                return false;
            }
            return write<float>(target, optional, parsed);
        }

        case ValueType::Bool:
        {
            return write<bool>(target, optional, data.toBool());
        }

        case ValueType::String8:
            return write<String8>(target, optional, su::unicode::decode(data.str(), data.length()).c_str());
        case ValueType::String18:
            return write<StringN<18>>(target, optional, su::unicode::decode(data.str(), data.length()).c_str());
        case ValueType::String32:
            return write<String32>(target, optional, su::unicode::decode(data.str(), data.length()).c_str());
        case ValueType::String63:
            return write<StringN<63>>(target, optional, su::unicode::decode(data.str(), data.length()).c_str());
        case ValueType::String64:
            return write<String64>(target, optional, su::unicode::decode(data.str(), data.length()).c_str());
        }
        return false;
    }
}
