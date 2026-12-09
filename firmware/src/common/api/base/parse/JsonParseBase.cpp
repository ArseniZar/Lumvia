#include "JsonParseBase.h"

namespace api::json
{
    std::unique_ptr<Convertible> Parse::parse(const gson::Entry &json, const std::map<const char *, Field, StrCompare> &expectedKeys)
    {
        if (expectedKeys.empty())
        {
            return std::make_unique<Error>(String256(F("Request schema has no fields")));
        }

        if (!json.is(JsonType::Object))
        {
            String256 buf;
            buf.add(F("Request body must be object, got "));
            buf.add(readJsonType(json.type()));
            return std::make_unique<Error>(buf);
        }

        if (json.length() == 0)
        {
            return std::make_unique<Error>(String256(F("Request body must not be empty")));
        }

        struct Key
        {
            const char *keyPtr;
            Key() = delete;
            Key(const char *keyPtr) : keyPtr(keyPtr) {}
            bool operator<(const Key &other) const
            {
                return strcmp(keyPtr, other.keyPtr) < 0;
            }
            const char *c_str() const
            {
                return keyPtr;  
            }
        };

        std::map<Key, Value> map;
        for (const auto &[key, _] : expectedKeys)
        {
            map[Key(key)] = std::monostate{};
        }

        for (int i = 0; i < (int)json.length(); ++i)
        {
            const gson::Entry &jsonPair = json.get(i);
            if (jsonPair.isContainer())
            {
                String256 buf;
                buf.add(F("Field '"));
                buf.add(jsonPair.key().c_str());
                buf.add(F("' must be string, number or boolean, got "));
                buf.add(readJsonType(jsonPair.type()));
                return std::make_unique<Error>(buf);
            }

            Text::Cstr jsonKeyCstr = jsonPair.key().c_str();
            Text::Cstr jsonValCstr = jsonPair.value().c_str();

            Key jsonKey(jsonKeyCstr);

            auto it = map.find(jsonKey);
            if (it == map.end())
            {
                continue; // (Unknown key ignored)
            }

            if (!std::holds_alternative<std::monostate>(it->second))
            {
                String256 buf;
                buf.add(F("Duplicate field '"));
                buf.add(jsonKey.c_str());
                buf.add('\'');
                return std::make_unique<Error>(buf);
            }

            const Field &field = expectedKeys.at(jsonKey.c_str());

            if (!Converter::isCompatible(jsonPair.type(), field.expectedType))
            {
                String256 buf;
                buf.add(F("Field '"));
                buf.add(jsonKey.c_str());
                buf.add(F("' must be "));
                buf.add(readType(field.expectedType));
                buf.add(F(", got "));
                buf.add(readJsonType(jsonPair.type()));
                return std::make_unique<Error>(buf);
            }

            const Value value = Converter::convert(jsonValCstr, field.expectedType);
            if (std::holds_alternative<std::monostate>(value))
            {
                String256 buf;
                buf.add(F("Field '"));
                buf.add(jsonKey.c_str());
                buf.add(F("' has invalid value '"));
                buf.add(jsonValCstr);
                buf.add(F("', expected "));
                buf.add(readType(field.expectedType));
                return std::make_unique<Error>(buf);
            }

            it->second = std::move(value);
        }

        std::map<const char *, Value, StrCompare> outMap;
        String128 missingKeys;
        uint8_t missingCount = 0;
        bool hasProvidedKnownValue = false;

        for (const auto &[key, value] : map)
        {
            if (!std::holds_alternative<std::monostate>(value))
            {
                hasProvidedKnownValue = true;
            }
            else if (expectedKeys.at(key.c_str()).required)
            {
                if (missingCount++ > 0)
                {
                    missingKeys.add(F(", "));
                }
                missingKeys.add('\'');
                missingKeys.add(key.c_str());
                missingKeys.add('\'');
            }

            outMap[key.c_str()] = std::move(value);
        }

        if (!hasProvidedKnownValue)
        {
            return std::make_unique<Error>(String256(F("Request body must contain at least one known field")));
        }

        if (missingCount > 0)
        {
            String256 buf;
            buf.add(missingCount == 1 ? F("Missing required field ") : F("Missing required fields "));
            buf.add(missingKeys.c_str());
            return std::make_unique<Error>(buf);
        }

        return std::make_unique<ParseSuccess<std::map<const char *, Value, StrCompare>>>(std::move(outMap));
    }
}