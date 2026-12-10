#pragma once
#ifndef JSON_PARSE_H
#define JSON_PARSE_H

#include <Arduino.h>
#include <StringN.h>
#include <GSON.h>
#include <memory>
#include <map>

#include "common/api/json/parse/JsonParseResult.h"
#include "common/api/json/parse/JsonConverter.h"
#include "common/api/json/types/JsonTypes.h"
#include "utils/helpers.h"

namespace api::json::parse
{
    struct Field
    {
        const ValueType expectedType;
        bool required;

        Field() = delete;
        Field(ValueType expectedType, bool required = true) : expectedType(expectedType), required(required) {}
    };

    std::unique_ptr<Result> parse(const gson::Entry &json, const std::map<const char *, Field, StrCompare> &expectedKeys);
}

#endif // JSON_PARSE_H