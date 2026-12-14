#include "common/api/json/types/JsonTypes.h"

namespace api::json
{
    const __FlashStringHelper* readType(ValueType t) {
        switch (t) {
            case ValueType::Bool: return F("boolean");
            case ValueType::Int: return F("integer");
            case ValueType::Float: return F("number");
            case ValueType::U_Int8: return F("integer (0-255)");
            case ValueType::U_Int16: return F("integer (0-65535)");
            case ValueType::U_Int32: return F("integer (0-4294967295)");
            case ValueType::String8:
            case ValueType::String18:
            case ValueType::String32:
            case ValueType::String63:
            case ValueType::String64: return F("string");
            default: return F("unknown");
        }
    }

    const __FlashStringHelper* readJsonType(JsonType t) {
        switch (t) {
            case JsonType::Object: return F("object");
            case JsonType::Array: return F("array");
            case JsonType::String: return F("string");
            case JsonType::Int: return F("integer");
            case JsonType::Float: return F("number");
            case JsonType::Bool: return F("boolean");
            case JsonType::Null: return F("null");
            default: return F("unknown");
        }
    }
}
