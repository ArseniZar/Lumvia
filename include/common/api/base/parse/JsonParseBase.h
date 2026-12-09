#pragma once
#ifndef JSON_PARSE_BASE_H
#define JSON_PARSE_BASE_H

#include <Arduino.h>
#include <StringN.h>
#include <GSON.h>
#include <map>
#include <variant>
#include "JsonResult.h"
#include "JsonConverter.h"
#include "JsonTypes.h"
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

    std::variant<ParseSuccess<std::map<const char *, Value, StrCompare>>, ParseError> parse(const gson::Entry &json, const std::map<const char *, Field, StrCompare> &expectedKeys);
}

#endif // JSON_PARSE_BASE_H