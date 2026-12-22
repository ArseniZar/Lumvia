#include "JsonSerialization.h"

namespace api::json::serialization
{
    namespace
    {
        template <typename T>
        const T &read(const Field &field)
        {
            return *static_cast<const T *>(field.source);
        }
    }

    gson::Str serialization(const std::initializer_list<std::pair<const char *, Field>> &pairs)
    {
        gson::Str j;
        for (const auto &[key, field] : pairs)
        {
            switch (field.type)
            {
            case ValueType::Bool:
                j[key] = read<bool>(field);
                break;
            case ValueType::Int:
                j[key] = read<int>(field);
                break;
            case ValueType::Float:
                j[key] = read<float>(field);
                break;
            case ValueType::U_Int8:
                j[key] = read<uint8_t>(field);
                break;
            case ValueType::U_Int16:
                j[key] = read<uint16_t>(field);
                break;
            case ValueType::U_Int32:
                j[key] = read<uint32_t>(field);
                break;
            case ValueType::String8:
                j[key].escape(read<String8>(field).c_str());
                break;
            case ValueType::String18:
                j[key].escape(read<StringN<18>>(field).c_str());
                break;
            case ValueType::String32:
                j[key].escape(read<String32>(field).c_str());
                break;
            case ValueType::String63:
                j[key].escape(read<StringN<63>>(field).c_str());
                break;
            case ValueType::String64:
                j[key].escape(read<String64>(field).c_str());
                break;
            }
        }
        return j;
    }
}