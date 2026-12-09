#include "JsonTypes.h"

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

    const __FlashStringHelper* readParseError(gson::Error e) {
        switch (e) {
            case gson::Error::Alloc: return F("not enough memory");
            case gson::Error::TooDeep: return F("nesting is too deep");
            case gson::Error::NoParent:
            case gson::Error::NotContainer: return F("invalid structure");
            case gson::Error::UnexComma: return F("unexpected comma");
            case gson::Error::UnexColon: return F("unexpected colon");
            case gson::Error::UnexToken: return F("unexpected token");
            case gson::Error::UnexQuotes: return F("unexpected quote");
            case gson::Error::UnexOpen: return F("unexpected opening bracket");
            case gson::Error::UnexClose: return F("unexpected closing bracket");
            case gson::Error::UnknownToken: return F("unknown token");
            case gson::Error::BrokenToken: return F("malformed token");
            case gson::Error::BrokenString: return F("unterminated string");
            case gson::Error::BrokenContainer: return F("unclosed object or array");
            case gson::Error::EmptyKey: return F("empty key");
            case gson::Error::IndexOverflow: return F("too many elements");
            case gson::Error::LongPacket: return F("payload is too large");
            case gson::Error::LongKey: return F("key is too long");
            case gson::Error::EmptyString: return F("empty input");
            default: return F("unknown error");
        }
    }
}
