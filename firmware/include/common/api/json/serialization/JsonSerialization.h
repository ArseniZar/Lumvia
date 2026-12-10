#pragma once
#ifndef JSON_SERIALIZATION_H
#define JSON_SERIALIZATION_H

#include <Arduino.h>
#include <GSON.h>
#include <initializer_list>
#include <utility>

#include "common/api/json/types/JsonTypes.h"

namespace api::json::serialization
{
    struct Field
    {
        Value value;

        Field() = delete;
        Field(const Value &value) : value(value) {}
    };

    gson::Str serialization(const std::initializer_list<std::pair<const char *, Field>> &pairs);
}

#endif // JSON_SERIALIZATION_H