#pragma once
#ifndef JSON_CONVERTER_H
#define JSON_CONVERTER_H

#include <GSON.h>
#include <optional>
#include <limits>
#include <type_traits>

#include "common/api/json/types/JsonTypes.h"

namespace api::json::converter
{
	bool isCompatible(JsonType actualType, ValueType expectedType);
	bool convert(const char *rawValue, ValueType expectedType, void *target, bool optional);
}

#endif // JSON_CONVERTER_H
