#pragma once
#ifndef OPTIONAL_UTILS_H
#define OPTIONAL_UTILS_H

#include <optional>

template <typename T, template <typename U> class Wrapped>
void fromOptional(const std::optional<T> &opt, Wrapped<T> &target)
{
    if (opt.has_value())
    {
        target = *opt;
    }
}

template <typename T>
void fromOptional(const std::optional<T> &opt, T &target)
{
    if (opt.has_value())
    {
        target = *opt;
    }
}

#endif // OPTIONAL_UTILS_H
