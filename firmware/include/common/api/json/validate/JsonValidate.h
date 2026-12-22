#pragma once
#ifndef JSON_VALIDATE_H
#define JSON_VALIDATE_H

#include <Arduino.h>
#include <memory>
#include <optional>
#include <utility>
#include <functional>
#include <initializer_list>

#include "common/api/json/validate/JsonValidateResult.h"

namespace api::json::validate
{
    struct Rule
    {
        std::function<bool()> check;
        const __FlashStringHelper *message;

        template <typename T, typename Handler>
        Rule(const T *target, Handler handler, const __FlashStringHelper *errorMessage)
            : check([target, handler]() { return handler(*target); }), message(errorMessage) {}

        template <typename T, typename Handler>
        Rule(const std::optional<T> *target, Handler handler, const __FlashStringHelper *errorMessage)
            : check([target, handler]() { return !*target || handler(**target); }), message(errorMessage) {}
    };

    std::unique_ptr<Result> validate(std::initializer_list<std::pair<const char *, Rule>> rules);

    /*======================Rules==============================*/

    namespace rule
    {
        inline auto length(size_t min, size_t max)
        {
            return [min, max](const auto &value) { return value.length() >= min && value.length() <= max; };
        }

        inline auto range(long long min, long long max)
        {
            return [min, max](const auto &value) { return static_cast<long long>(value) >= min && static_cast<long long>(value) <= max; };
        }

        inline auto noControlChars()
        {
            return [](const auto &value)
            {
                for (const char *c = value.c_str(); *c; ++c)
                {
                    if (static_cast<uint8_t>(*c) < 0x20 || *c == 0x7F)
                    {
                        return false;
                    }
                }
                return true;
            };
        }

        inline auto printableAscii()
        {
            return [](const auto &value)
            {
                for (const char *c = value.c_str(); *c; ++c)
                {
                    if (static_cast<uint8_t>(*c) < 0x20 || static_cast<uint8_t>(*c) > 0x7E)
                    {
                        return false;
                    }
                }
                return true;
            };
        }

        inline auto onlyChars(const char *allowed)
        {
            return [allowed](const auto &value)
            {
                for (const char *c = value.c_str(); *c; ++c)
                {
                    if (!strchr(allowed, *c))
                    {
                        return false;
                    }
                }
                return true;
            };
        }

        inline auto notAtEdges(char symbol)
        {
            return [symbol](const auto &value)
            {
                const size_t length = value.length();
                return length == 0 || (value.c_str()[0] != symbol && value.c_str()[length - 1] != symbol);
            };
        }
    }
}

#define JSON_RULE(object, name, ...) {#name, {&(object).name, __VA_ARGS__}}

#endif // JSON_VALIDATE_H
