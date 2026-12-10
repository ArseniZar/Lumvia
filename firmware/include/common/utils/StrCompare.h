#pragma once
#ifndef STR_COMPARE_H
#define STR_COMPARE_H

#include <cstring>

struct StrCompare
{
    bool operator()(const char *a, const char *b) const { return strcmp(a, b) < 0; }
};

struct StrEqual
{
    bool operator()(const char *a, const char *b) const { return strcmp(a, b) == 0; }
};

#endif // STR_COMPARE_H
