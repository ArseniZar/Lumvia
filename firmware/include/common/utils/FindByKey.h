#pragma once
#ifndef FIND_BY_KEY_H
#define FIND_BY_KEY_H

#include <functional>
#include <iterator>

template <typename Range, typename K, typename KeyEqual = std::equal_to<>>
auto findByKey(Range &range, const K &key, KeyEqual equal = {}) -> decltype(std::begin(range))
{
    auto it = std::begin(range);
    for (; it != std::end(range); ++it)
    {
        if (equal(it->first, key))
        {
            break;
        }
    }
    return it;
}

#endif // FIND_BY_KEY_H
