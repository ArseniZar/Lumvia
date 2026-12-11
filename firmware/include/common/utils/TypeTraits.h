#pragma once
#ifndef TYPE_TRAITS_H
#define TYPE_TRAITS_H

#include <tuple>
#include <type_traits>
#include <variant>

template <typename T>
struct is_variant : std::false_type {};

template <typename... Args>
struct is_variant<std::variant<Args...>> : std::true_type {};

template <typename T, typename Pair>
struct has_type_in_pair : std::false_type {};

template <typename T, template <typename U1, typename U2> class Pair, typename U1, typename U2>
struct has_type_in_pair<T, Pair<U1, U2>> : std::is_same<T, U1> {};

template <typename T, typename Tuple>
struct has_type_in_tuple_with_pair : std::false_type {};

template <typename T, typename... Args>
struct has_type_in_tuple_with_pair<T, std::tuple<Args...>>
{
    static constexpr bool value = (has_type_in_pair<T, Args>::value || ...);
};

#endif // TYPE_TRAITS_H
