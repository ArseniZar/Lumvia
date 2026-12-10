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
	Value convert(const char *rawValue, ValueType expectedType);

	template <typename T>
	std::optional<T> toOptional(const Value &value);
}

#include "common/api/json/parse/JsonConverter.tpp"
#endif // JSON_CONVERTER_H
