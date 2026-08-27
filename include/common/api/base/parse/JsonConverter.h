#pragma once
#ifndef JSON_CONVERTER_H
#define JSON_CONVERTER_H

#include <GSON.h>
#include "JsonTypes.h"
#include <optional>
#include <limits>
#include <type_traits>

namespace api::json::converter
{
		bool isCompatible(JsonType actualType, ValueType expectedType);
		Value convert(const char *rawValue, ValueType expectedType);

		template <typename T>
		std::optional<T> toOptional(const Value &value);

		template <typename T>
		std::optional<T> toOptional(Value &&value);
}

#include "JsonConverter.tpp"
#endif // JSON_CONVERTER_H
