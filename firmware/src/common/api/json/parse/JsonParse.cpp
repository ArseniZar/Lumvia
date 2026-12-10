#include "JsonParse.h"

namespace api::json::parse
{
    std::unique_ptr<Error> parse(const gson::Entry &json, std::initializer_list<std::pair<const char *, Field>> expectedKeys)
    {
        if (expectedKeys.size() == 0)
        {
            return std::make_unique<Error>(F("Request schema has no fields"));
        }

        if (expectedKeys.size() > JSON_PARSE_MAX_FIELDS)
        {
            return std::make_unique<Error>(F("Request schema has too many fields"));
        }

        if (!json.is(JsonType::Object))
        {
            auto error = std::make_unique<Error>(F("Request body must be object, got "));
            error->message.add(readJsonType(json.type()));
            return error;
        }

        if (json.length() == 0)
        {
            return std::make_unique<Error>(F("Request body must not be empty"));
        }

        bool found[JSON_PARSE_MAX_FIELDS] = {}; // found[i]: expectedKeys[i] was in the JSON
        bool anyFound = false;

        for (size_t i = 0; i < json.length(); ++i)
        {
            const gson::Entry &jsonPair = json.get(i);
            Text::Cstr jsonKeyCstr = jsonPair.key().c_str();

            auto fieldIt = findByKey(expectedKeys, jsonKeyCstr, StrEqual{});
            if (fieldIt == expectedKeys.end())
            {
                continue; // (Unknown key ignored)
            }

            if (jsonPair.isContainer())
            {
                auto error = std::make_unique<Error>(F("Field '"));
                error->message.add(jsonKeyCstr);
                error->message.add(F("' must be string, number or boolean, got "));
                error->message.add(readJsonType(jsonPair.type()));
                return error;
            }

            const Field &field = fieldIt->second;
            bool &isFound = found[fieldIt - expectedKeys.begin()];

            if (isFound)
            {
                auto error = std::make_unique<Error>(F("Duplicate field '"));
                error->message.add(jsonKeyCstr);
                error->message.add('\'');
                return error;
            }

            if (!converter::isCompatible(jsonPair.type(), field.expectedType))
            {
                auto error = std::make_unique<Error>(F("Field '"));
                error->message.add(jsonKeyCstr);
                error->message.add(F("' must be "));
                error->message.add(readType(field.expectedType));
                error->message.add(F(", got "));
                error->message.add(readJsonType(jsonPair.type()));
                return error;
            }

            Text::Cstr jsonValCstr = jsonPair.value().c_str();
            if (!converter::convert(jsonValCstr, field.expectedType, field.target, !field.required))
            {
                auto error = std::make_unique<Error>(F("Field '"));
                error->message.add(jsonKeyCstr);
                error->message.add(F("' has invalid value '"));
                error->message.add(jsonValCstr);
                error->message.add(F("', expected "));
                error->message.add(readType(field.expectedType));
                return error;
            }

            isFound = true;
            anyFound = true;
        }

        if (!anyFound)
        {
            return std::make_unique<Error>(F("Request body must contain at least one known field"));
        }

        uint8_t missingCount = 0;
        for (size_t i = 0; i < expectedKeys.size(); ++i)
        {
            if (expectedKeys.begin()[i].second.required && !found[i])
            {
                ++missingCount;
            }
        }

        if (missingCount > 0)
        {
            auto error = std::make_unique<Error>(missingCount == 1 ? F("Missing required field ") : F("Missing required fields "));
            bool first = true;
            for (size_t i = 0; i < expectedKeys.size(); ++i)
            {
                const auto &[key, field] = expectedKeys.begin()[i];
                if (!field.required || found[i])
                {
                    continue;
                }
                if (!first)
                {
                    error->message.add(F(", "));
                }
                first = false;
                error->message.add('\'');
                error->message.add(key);
                error->message.add('\'');
            }
            return error;
        }

        return nullptr;
    }
}
