#pragma once
#ifndef JSON_PARSE_H
#define JSON_PARSE_H

#include <Arduino.h>
#include <StringN.h>
#include <GSON.h>
#include <memory>
#include <initializer_list>
#include <optional>
#include <utility>

#include "common/api/json/parse/JsonParseResult.h"
#include "common/api/json/parse/JsonConverter.h"
#include "common/api/json/types/JsonTypes.h"
#include "utils/FindByKey.h"
#include "utils/StrCompare.h"

#ifndef JSON_PARSE_MAX_FIELDS
#define JSON_PARSE_MAX_FIELDS 32 
#endif

static_assert(JSON_PARSE_MAX_FIELDS > 0, "JSON_PARSE_MAX_FIELDS must be positive");

namespace api::json::parse
{
    struct Field
    {
        const ValueType expectedType;
        bool required;
        void *target;

        Field() = delete;

        template <typename T>
        Field(T *target) : expectedType(valueTypeOf<T>()), required(true), target(target) {}

        template <typename T>
        Field(std::optional<T> *target) : expectedType(valueTypeOf<T>()), required(false), target(target) {}
    };

    std::unique_ptr<Error> parse(const gson::Entry &json, std::initializer_list<std::pair<const char *, Field>> expectedKeys);
}

#define JSON_FIELD(object, name) {#name, &(object).name}

#endif // JSON_PARSE_H